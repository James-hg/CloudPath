import test from "node:test";
import assert from "node:assert/strict";
import {
  availability,
  contains,
  evaluate,
  glob,
  hops,
  monthly,
  network,
  reach,
  subnets,
} from "../ui/sim";

const policy = (...Statement: object[]) =>
  JSON.stringify({ Version: "2012-10-17", Statement });
const notes = "arn:aws:s3:::study-example/notes/week1.md";
const read = {
  Effect: "Allow",
  Action: "s3:GetObject",
  Resource: "arn:aws:s3:::study-example/notes/*",
};
test("IAM denies by default, allows on a match and lets deny win", () => {
  assert.equal(evaluate(policy(read), "s3:GetObject", notes).allowed, true);
  assert.equal(evaluate(policy(read), "S3:getobject", notes).allowed, true);
  const remove = evaluate(policy(read), "s3:DeleteObject", notes);
  assert.equal(remove.allowed, false);
  assert.match(remove.why, /Implicit/);
  assert.equal(
    evaluate(policy(read), "s3:GetObject", notes.replace("notes", "Notes"))
      .allowed,
    false,
  );
  const deny = { Effect: "Deny", Action: "s3:*", Resource: "*" };
  const both = evaluate(policy(read, deny), "s3:GetObject", notes);
  assert.equal(both.allowed, false);
  assert.match(both.why, /Explicit deny. Statement 2/);
});
test("IAM handles NotAction, a single statement and conditions", () => {
  const all = { Effect: "Allow", NotAction: "iam:*", Resource: "*" };
  const single = JSON.stringify({ Statement: all });
  assert.equal(evaluate(single, "s3:GetObject", notes).allowed, true);
  assert.equal(evaluate(single, "iam:CreateUser", "*").allowed, false);
  const only = evaluate(
    policy({ ...read, Condition: { Bool: {} } }),
    "s3:GetObject",
    notes,
  );
  assert.equal(only.matches[0].condition, true);
});
test("IAM explains malformed policies", () => {
  assert.throws(() => evaluate("{", "a:b", "*"), /not valid JSON/);
  assert.throws(() => evaluate("null", "a:b", "*"), /Statement/);
  assert.throws(() => evaluate("{}", "a:b", "*"), /Statement/);
  assert.throws(
    () => evaluate(policy({ ...read, Effect: "allow" }), "a:b", "*"),
    /Effect/,
  );
  assert.throws(
    () => evaluate(policy({ Effect: "Allow", Action: "*" }), "a:b", "*"),
    /Resource/,
  );
  assert.ok(
    glob("a.c*", "a.cd") && !glob("a.c*", "abcd") && glob("a?c", "abc"),
  );
});
test("subnets are split and AWS addresses are reserved", () => {
  const s = subnets("10.0.0.0/16", 24);
  assert.equal(s.count, 256);
  assert.equal(s.usable, 251);
  assert.deepEqual(s.list[1], {
    cidr: "10.0.1.0/24",
    first: "10.0.1.4",
    last: "10.0.1.254",
  });
  assert.equal(subnets("192.168.1.0/28", 28).usable, 11);
  assert.equal(subnets("223.255.0.0/16", 17).list[1].cidr, "223.255.128.0/17");
  assert.equal(network("10.0.5.9/16").start, network("10.0.0.0/16").start);
  assert.ok(contains("10.0.1.0/24", "10.0.1.255"));
  assert.ok(!contains("10.0.1.0/24", "10.0.2.0"));
  for (const bad of [
    "10.0.0.0",
    "10.0.0.0/33",
    "10.0.0/16",
    "10.0.0.256/16",
    "1.1.1.1/16/2",
    "",
  ])
    assert.throws(() => network(bad), bad);
  assert.throws(() => subnets("10.0.0.0/8", 24), /between \/16 and \/28/);
  assert.throws(() => subnets("10.0.0.0/20", 16), /between \/20 and \/28/);
});
test("the first broken hop explains the symptom", () => {
  assert.equal(reach([]), null);
  assert.equal(reach(["aclOut", "group"])!.id, "group");
  assert.deepEqual(
    hops.filter((h) => h.symptom === "refused").map((h) => h.id),
    ["listening"],
  );
});
test("availability multiplies in series and improves with copies", () => {
  const web = { name: "Web", percent: 99, copies: 1 };
  const near = (a: number, b: number) =>
    assert.ok(Math.abs(a - b) < 1e-6, a + "");
  near(availability([web, web]).percent, 98.01);
  near(availability([{ ...web, copies: 2 }]).percent, 99.99);
  near(availability([web]).minutes, 432);
});
test("the cost example from lesson 6 adds up", () => {
  const u = {
    servers: 1,
    hours: 100,
    rate: 0.02,
    storage: 10,
    storageRate: 0.1,
    transfer: 0,
    transferRate: 0.09,
    discount: 40,
  };
  assert.equal(monthly(u).total, 3);
  assert.equal(monthly({ ...u, hours: 0 }).total, 1);
  assert.ok(Math.abs(monthly(u).breakEven - 438) < 1e-9);
});
