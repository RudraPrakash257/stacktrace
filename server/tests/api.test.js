/** The real API on a temporary MongoDB server: who may see and change what. */
const fs = require("fs");
const path = require("path");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const app = require("../src/app");

const PASSWORD = "Passw0rd-test";
const PNG = Buffer.from("iVBORw0KGgo=", "base64");
let mongo;
let ann, ben, eve;
let annProject, eveProject;

/** A signed-in user: ann.get("/x"), ann.post("/x", body) … */
async function signUp(name) {
  const email = `${name}@test.com`;
  const res = await request(app).post("/api/v1/auth/register").send({ name, email, password: PASSWORD });
  expect(res.status).toBe(201);
  const call = (method) => (url, body) =>
    request(app)[method](`/api/v1${url}`).set("Authorization", `Bearer ${res.body.data.accessToken}`).send(body);
  return {
    id: res.body.data.user.id, email, cookie: res.headers["set-cookie"], token: res.body.data.accessToken,
    get: call("get"), post: call("post"), patch: call("patch"), delete: call("delete"),
  };
}

const newProject = async (user, name) => (await user.post("/projects", { name })).body.data.project.id;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init())); // build indexes
  ann = await signUp("ann");
  ben = await signUp("ben");
  eve = await signUp("eve");
  annProject = await newProject(ann, "Ann project");
  eveProject = await newProject(eve, "Eve project");
  await ann.post(`/projects/${annProject}/members`, { email: ben.email, role: "admin" });
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("signing in", () => {
  test("rejects a wrong password and a missing token", async () => {
    const wrong = await request(app).post("/api/v1/auth/login").send({ email: ann.email, password: "nope" });
    expect(wrong.status).toBe(401);
    expect((await request(app).get("/api/v1/projects")).status).toBe(401);
  });

  test("a refresh token works once", async () => {
    const refresh = () => request(app).post("/api/v1/auth/refresh-token").set("Cookie", ann.cookie);
    expect((await refresh()).status).toBe(200);
    expect((await refresh()).status).toBe(401);
  });

  test("never returns the password", async () => {
    const res = await ann.get("/auth/me");
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/i);
  });
});

describe("projects", () => {
  test("outsiders cannot open a project", async () => {
    expect((await eve.get(`/projects/${annProject}`)).status).toBe(403);
    expect((await eve.get(`/projects/${annProject}/tasks`)).status).toBe(403);
  });

  test("viewers can read but not create", async () => {
    const project = await newProject(ann, "Viewer project");
    await ann.post(`/projects/${project}/members`, { email: eve.email, role: "viewer" });
    expect((await eve.get(`/projects/${project}/tasks`)).status).toBe(200);
    expect((await eve.post(`/projects/${project}/tasks`, { title: "Nope" })).status).toBe(403);
  });

  test("an admin cannot demote the owner", async () => {
    const res = await ben.patch(`/projects/${annProject}/members/${ann.id}`, { role: "viewer" });
    expect(res.status).toBe(403);
    expect((await ann.get(`/projects/${annProject}`)).body.data.project.myRole).toBe("owner");
  });

  test("stats count open work in the user's projects only", async () => {
    const project = await newProject(ben, "Stats project");
    const before = (await ben.get("/projects/stats")).body.data;
    const add = (kind, body) => ben.post(`/projects/${project}/${kind}`, body);
    await add("tasks", { title: "Open" });
    await add("tasks", { title: "Finished", status: "done" });
    await add("bugs", { title: "Open bug", description: "Still happening" });
    await eve.post(`/projects/${eveProject}/tasks`, { title: "Not Ben's" });
    expect((await ben.get("/projects/stats")).body.data).toEqual({
      openTasks: before.openTasks + 1, openBugs: before.openBugs + 1, snippets: 0,
    });
  });

  test("search treats special characters as text", async () => {
    expect((await ann.get("/projects/search?q=(")).status).toBe(200);
    expect((await ann.get("/projects/search?q=.*")).body.data.projects).toEqual([]);
    expect((await ann.get("/projects/search?q=ann")).body.data.projects).toHaveLength(1);
  });
});

describe.each([
  ["tasks", "task", { title: "Secret task" }],
  ["bugs", "bug", { title: "Secret bug", description: "Only for Ann's team" }],
  ["docs", "doc", { title: "Secret doc", content: "Only for Ann's team" }],
])("%s", (kind, key, body) => {
  test("can be created, changed and deleted by the team", async () => {
    const url = `/projects/${annProject}/${kind}`;
    const created = await ann.post(url, body);
    expect(created.status).toBe(201);
    const item = `${url}/${created.body.data[key].id}`;
    expect((await ann.patch(item, { title: "New title" })).body.data[key].title).toBe("New title");
    expect((await ann.delete(item)).status).toBe(204);
    expect((await ann.get(item)).status).toBe(404);
  });

  test("cannot be reached through someone else's own project", async () => {
    const created = await ann.post(`/projects/${annProject}/${kind}`, body);
    const id = created.body.data[key].id;
    const viaEve = `/projects/${eveProject}/${kind}/${id}`;
    expect((await eve.get(viaEve)).status).toBe(404);
    expect((await eve.patch(viaEve, { title: "Hacked" })).status).toBe(404);
    expect((await eve.delete(viaEve)).status).toBe(404);
    if (kind !== "docs") expect((await eve.post(`${viaEve}/comments`, { body: "Hi" })).status).toBe(404);
    expect((await ann.get(`/projects/${annProject}/${kind}/${id}`)).body.data[key].title).toBe(body.title);
  });
});

describe("docs", () => {
  test("saving a title and content together keeps both", async () => {
    const url = `/projects/${annProject}/docs`;
    const { id } = (await ann.post(url, { title: "Old", content: "old" })).body.data.doc;
    const { doc } = (await ann.patch(`${url}/${id}`, { title: "New", content: "new" })).body.data;
    expect(doc).toMatchObject({ title: "New", content: "new" });
    expect(doc.versions).toHaveLength(1);
  });

  test("authors and project admins can delete, other members cannot", async () => {
    const project = await newProject(ann, "Docs project");
    await ann.post(`/projects/${project}/members`, { email: ben.email, role: "member" });
    await ann.post(`/projects/${project}/members`, { email: eve.email, role: "member" });
    const url = `/projects/${project}/docs`;
    const write = async () => (await ben.post(url, { title: "By Ben" })).body.data.doc.id;
    const [first, second] = [await write(), await write()];
    expect((await eve.delete(`${url}/${first}`)).status).toBe(403);
    expect((await ben.delete(`${url}/${first}`)).status).toBe(204);
    expect((await ann.delete(`${url}/${second}`)).status).toBe(204);
  });
});

describe("snippets", () => {
  let secret, shared;

  beforeAll(async () => {
    const make = async (body) =>
      (await ann.post("/snippets", { code: "x = 1", language: "python", ...body })).body.data.snippet.id;
    secret = await make({ title: "Zebra private" });
    shared = await make({ title: "Zebra team", project: annProject });
  });

  const found = async (user, url) => (await user.get(url)).body.data.snippets.map((s) => s.id).sort();

  test("private ones are hidden from everyone else", async () => {
    expect(await found(ann, "/snippets/search?q=zebra")).toEqual([secret, shared].sort());
    expect(await found(eve, "/snippets/search?q=zebra")).toEqual([]);
    expect((await eve.get(`/snippets/${secret}`)).status).toBe(403);
    expect((await eve.post(`/snippets/${secret}/favorite`)).status).toBe(403);
  });

  test("project ones are visible to the project only", async () => {
    expect(await found(ben, `/snippets?project=${annProject}`)).toEqual([shared]);
    expect((await ben.get(`/snippets/${shared}`)).status).toBe(200);
    expect(await found(eve, `/snippets?project=${annProject}`)).toEqual([]);
  });

  test("cannot be added to a project you are not in", async () => {
    const body = { title: "Spam", code: "x", language: "python", project: annProject };
    expect((await eve.post("/snippets", body)).status).toBe(403);
  });
});

test("an avatar's file type comes from its content type, not its name", async () => {
  const res = await request(app)
    .post("/api/v1/users/me/avatar")
    .set("Authorization", `Bearer ${ann.token}`)
    .attach("avatar", PNG, { filename: "evil.html", contentType: "image/png" });
  const { avatar } = res.body.data.user;
  fs.rmSync(path.join(__dirname, "..", avatar));
  expect(avatar).toMatch(/\.png$/);
});

test("lists respect the limit and refuse a huge one", async () => {
  const url = `/projects/${annProject}/tasks`;
  await ann.post(url, { title: "One" });
  await ann.post(url, { title: "Two" });
  const page = (await ann.get(`${url}?limit=1`)).body.data;
  expect(page.tasks).toHaveLength(1);
  expect(page.hasMore).toBe(true);
  expect((await ann.get(`${url}?limit=100000`)).status).toBe(400);
});
