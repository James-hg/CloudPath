// Small offline models of AWS behavior for the Labs page.

// ---- IAM policy evaluation ----
type Statement = Record<string, unknown>;
const list = (v: unknown) => (Array.isArray(v) ? v : [v]).map(String);
export function glob(pattern: string, value: string, ignoreCase = false) {
  const source = pattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, "[^]*")
    .replace(/\?/g, "[^]");
  return new RegExp("^" + source + "$", ignoreCase ? "i" : "").test(value);
}
export type Verdict = {
  allowed: boolean;
  why: string;
  matches: { index: number; effect: string; condition: boolean }[];
};
export function evaluate(
  text: string,
  action: string,
  resource: string,
): Verdict {
  let policy: { Statement?: unknown };
  try {
    policy = JSON.parse(text);
  } catch (e) {
    throw Error("This is not valid JSON. " + (e as Error).message);
  }
  if (!policy?.Statement) throw Error("A policy needs a Statement.");
  const statements = (
    Array.isArray(policy.Statement) ? policy.Statement : [policy.Statement]
  ) as Statement[];
  const matches: Verdict["matches"] = [];
  statements.forEach((s, index) => {
    const at = "Statement " + (index + 1);
    if (typeof s !== "object" || !s) throw Error(at + " must be an object.");
    if (s.Effect !== "Allow" && s.Effect !== "Deny")
      throw Error(at + ' needs an Effect of "Allow" or "Deny".');
    if (!s.Action === !s.NotAction)
      throw Error(at + " needs either Action or NotAction.");
    if (!s.Resource === !s.NotResource)
      throw Error(at + " needs either Resource or NotResource.");
    const covers = s.Action
      ? list(s.Action).some((p) => glob(p, action, true))
      : !list(s.NotAction).some((p) => glob(p, action, true));
    const applies = s.Resource
      ? list(s.Resource).some((p) => glob(p, resource))
      : !list(s.NotResource).some((p) => glob(p, resource));
    if (covers && applies)
      matches.push({ index, effect: s.Effect, condition: !!s.Condition });
  });
  const deny = matches.find((m) => m.effect === "Deny");
  if (deny)
    return {
      allowed: false,
      matches,
      why: `Explicit deny. Statement ${deny.index + 1} denies this request, and a deny overrides any allow.`,
    };
  const allow = matches.find((m) => m.effect === "Allow");
  if (allow)
    return {
      allowed: true,
      matches,
      why: `Statement ${allow.index + 1} allows this action on this resource, and nothing denies it.`,
    };
  return {
    allowed: false,
    matches,
    why: "Implicit deny. No statement matches both the action and the resource, and access is denied by default.",
  };
}

// ---- Subnets ----
export function address(text: string) {
  const parts = text.trim().split(".");
  if (
    parts.length !== 4 ||
    !parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) < 256)
  )
    throw Error("Use four numbers from 0 to 255, such as 10.0.1.25.");
  return parts.reduce((n, p) => n * 256 + Number(p), 0);
}
export const dotted = (n: number) =>
  [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join(".");
export function network(text: string) {
  const [ip, bits, more] = text.trim().split("/");
  const prefix = Number(bits);
  if (!/^\d{1,2}$/.test(bits || "") || more !== undefined || prefix > 32)
    throw Error("Write a range such as 10.0.0.0/16.");
  const size = 2 ** (32 - prefix);
  const start = Math.floor(address(ip) / size) * size;
  return { start, size, prefix, end: start + size - 1 };
}
export function subnets(vpc: string, prefix: number, limit = 8) {
  const v = network(vpc);
  if (v.prefix < 16 || v.prefix > 28)
    throw Error("A VPC range must be between /16 and /28.");
  if (prefix < v.prefix || prefix > 28)
    throw Error(`Subnets here must be between /${v.prefix} and /28.`);
  const size = 2 ** (32 - prefix);
  const count = v.size / size;
  return {
    start: v.start,
    count,
    // AWS reserves the first four addresses and the last one in every subnet.
    usable: size - 5,
    list: Array.from({ length: Math.min(count, limit) }, (_, i) => ({
      cidr: dotted(v.start + i * size) + "/" + prefix,
      first: dotted(v.start + i * size + 4),
      last: dotted(v.start + (i + 1) * size - 2),
    })),
  };
}
export const contains = (cidr: string, ip: string) => {
  const n = network(cidr);
  const a = address(ip);
  return a >= n.start && a <= n.end;
};

// ---- Can a browser reach the server? ----
// Listed in the order a request meets them. The reply comes last.
export const hops = [
  {
    id: "address",
    name: "The instance has a public IPv4 address",
    symptom: "timeout",
    clue: "The instance details show a private address only.",
    fix: "There is no address for the browser to connect to. Assign a public or Elastic IP, or use a load balancer.",
  },
  {
    id: "route",
    name: "The subnet routes 0.0.0.0/0 to an internet gateway",
    symptom: "timeout",
    clue: "The route table lists only the local VPC range.",
    fix: "Without this route the subnet is private and traffic cannot come and go through the internet gateway.",
  },
  {
    id: "aclIn",
    name: "The network ACL allows inbound port 443",
    symptom: "timeout",
    clue: "Every instance in this subnet is affected. The same security group works in another subnet.",
    fix: "The network ACL filters the whole subnet before traffic reaches the security group.",
  },
  {
    id: "group",
    name: "The security group allows inbound port 443",
    symptom: "timeout",
    clue: "Another instance in the same subnet, with a different security group, answers normally.",
    fix: "A security group drops anything it does not allow, without replying. That is why the browser waits.",
  },
  {
    id: "listening",
    name: "A web server is listening on port 443",
    symptom: "refused",
    clue: "The error appears at once, so packets do reach the machine.",
    fix: "A refused connection means the operating system answered that nothing uses this port. Start or fix the server.",
  },
  {
    id: "aclOut",
    name: "The network ACL allows outbound ports 1024-65535",
    symptom: "timeout",
    clue: "The server log shows the connection arriving, but the browser never hears back.",
    fix: "Network ACLs are stateless. The reply goes to a temporary high port and needs its own outbound rule.",
  },
] as const;
export type Hop = (typeof hops)[number]["id"];
export const reach = (broken: Hop[]) =>
  hops.find((h) => broken.includes(h.id)) ?? null;

// ---- Availability ----
export type Tier = { name: string; percent: number; copies: number };
export function availability(tiers: Tier[]) {
  const total = tiers.reduce(
    (p, t) => p * (1 - (1 - t.percent / 100) ** t.copies),
    1,
  );
  return { percent: total * 100, minutes: (1 - total) * 30 * 24 * 60 };
}

// ---- Cost ----
export type Usage = {
  servers: number;
  hours: number;
  rate: number;
  storage: number;
  storageRate: number;
  transfer: number;
  transferRate: number;
  discount: number;
};
export function monthly(u: Usage) {
  const compute = u.servers * u.hours * u.rate;
  const storage = u.storage * u.storageRate;
  const transfer = u.transfer * u.transferRate;
  // A commitment is paid for every hour of the month, used or not.
  const committed = u.servers * 730 * u.rate * (1 - u.discount / 100);
  return {
    compute,
    storage,
    transfer,
    total: compute + storage + transfer,
    committed,
    breakEven: 730 * (1 - u.discount / 100),
  };
}
