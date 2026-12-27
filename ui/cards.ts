import { addDays } from "date-fns";
import { services } from "./services";
import { day, type Card, type Study } from "./model";

// Card ids are saved with your schedule. Append new cards and keep old ids.
const ideas: [string, string, string][] = [
  [
    "region",
    "Region",
    "A geographic area made of several Availability Zones. You choose where data lives.",
  ],
  [
    "az",
    "Availability Zone",
    "One or more data centers with their own power and network, isolated from other zones in the Region.",
  ],
  [
    "edge",
    "Edge location",
    "A site close to users where CloudFront caches content.",
  ],
  [
    "elastic",
    "Elasticity",
    "Capacity grows and shrinks automatically with demand.",
  ],
  [
    "scaleout",
    "Scale out vs scale up",
    "Out: add more machines. Up: make one machine bigger.",
  ],
  [
    "ha",
    "High availability vs fault tolerance",
    "High availability recovers quickly with little downtime. Fault tolerance continues without interruption.",
  ],
  [
    "durable",
    "Durability vs availability",
    "Durability: the data is not lost. Availability: you can reach it right now.",
  ],
  [
    "capex",
    "Fixed cost vs variable cost",
    "Fixed is paid in advance whatever you use. Variable follows usage.",
  ],
  [
    "shared",
    "Shared responsibility in one line",
    "AWS secures the cloud itself. You secure what you put in it.",
  ],
  [
    "pillars",
    "Six Well-Architected pillars",
    "Operational excellence, security, reliability, performance efficiency, cost optimization, sustainability.",
  ],
  [
    "caf",
    "Six AWS CAF perspectives",
    "Business, people, governance, platform, security, operations.",
  ],
  [
    "seven",
    "Migration strategies",
    "Rehost, replatform, refactor, repurchase, relocate, retain, retire.",
  ],
  [
    "authn",
    "Authentication vs authorization",
    "Authentication proves who you are. Authorization decides what you may do.",
  ],
  [
    "policyeval",
    "How IAM decides",
    "Denied by default. An allow grants access. An explicit deny always wins.",
  ],
  [
    "least",
    "Least privilege",
    "Grant only the actions and resources that a task needs.",
  ],
  [
    "role",
    "IAM role",
    "An identity that is assumed for a while and supplies temporary credentials.",
  ],
  [
    "trust",
    "Trust policy vs permissions policy",
    "Trust: who may assume the role. Permissions: what the role may do.",
  ],
  [
    "root",
    "Protecting the root user",
    "MFA on, no access keys, never for daily work.",
  ],
  [
    "scp",
    "Service control policy",
    "A limit on what accounts in an organization can be allowed to do. It grants nothing.",
  ],
  [
    "sg",
    "Security group",
    "Stateful, allow rules only, attached to a network interface.",
  ],
  [
    "nacl",
    "Network ACL",
    "Stateless, allow and deny rules in number order, applied to a subnet.",
  ],
  [
    "publicsubnet",
    "What makes a subnet public?",
    "A route to an internet gateway.",
  ],
  [
    "nat",
    "NAT gateway",
    "Lets private instances start outbound connections. It has hourly and per-GB charges.",
  ],
  [
    "cidr",
    "How many addresses are in a /24?",
    "256. AWS reserves 5 in each subnet, which leaves 251.",
  ],
  [
    "endpoint",
    "VPC endpoint",
    "Private access from a VPC to a service such as S3, without the internet.",
  ],
  [
    "stop",
    "Stop vs terminate an EC2 instance",
    "Stop: compute charges end and EBS volumes stay. Terminate: the instance is gone and its root volume is usually deleted.",
  ],
  [
    "ami",
    "AMI vs instance type",
    "The AMI is the starting disk image. The type sets CPU, memory and network.",
  ],
  [
    "families",
    "EC2 families",
    "General purpose, compute, memory, storage and accelerated computing.",
  ],
  [
    "spot",
    "Spot Instances",
    "Spare capacity at a large discount that AWS can reclaim. Use it for interruptible work.",
  ],
  [
    "savings",
    "Savings Plan",
    "A discount for committing to an hourly spend for one or three years.",
  ],
  [
    "dedicated",
    "Dedicated Host",
    "A whole physical server for you. It helps with licenses counted per core or socket.",
  ],
  [
    "block",
    "Object, block and file storage",
    "Object: S3. Block: EBS. File: EFS and FSx.",
  ],
  [
    "classes",
    "S3 classes from frequent to rare",
    "Standard, Standard-IA, Glacier Instant, Glacier Flexible, Glacier Deep Archive. Intelligent-Tiering moves objects for you.",
  ],
  [
    "lifecycle",
    "S3 lifecycle rule",
    "Moves or deletes objects automatically as they age.",
  ],
  [
    "multiaz",
    "Multi-AZ vs read replica",
    "Multi-AZ: failover. Read replica: more read capacity.",
  ],
  [
    "pksk",
    "DynamoDB partition key and sort key",
    "The partition key groups items. The sort key orders them. Together they must be unique.",
  ],
  [
    "query",
    "DynamoDB Query vs Scan",
    "Query reads one partition key. Scan reads the whole table.",
  ],
  [
    "event",
    "Lambda event and context",
    "The event is the input. The context describes this invocation.",
  ],
  [
    "cold",
    "Cold start",
    "Extra delay while Lambda prepares a new environment for your function.",
  ],
  [
    "idem",
    "Idempotent",
    "Repeating the operation has the same effect as doing it once.",
  ],
  [
    "queue",
    "Why put a queue between services?",
    "The sender keeps working when the receiver is slow or down.",
  ],
  [
    "rto",
    "RTO vs RPO",
    "RTO: how long you can be down. RPO: how much recent data you can lose.",
  ],
  [
    "dr",
    "Disaster recovery from cheap to fast",
    "Backup and restore, pilot light, warm standby, multi-site active-active.",
  ],
  [
    "logmetric",
    "Log vs metric",
    "A log records one event. A metric is a number measured over time.",
  ],
  [
    "p95",
    "95th percentile latency",
    "95% of requests finished within this time. It shows slowness that an average hides.",
  ],
  [
    "iac",
    "Infrastructure as code",
    "Resources described in files, so they can be reviewed, repeated and removed together.",
  ],
  [
    "drift",
    "Configuration drift",
    "Real resources no longer match the template because someone changed them by hand.",
  ],
  [
    "budget",
    "Does a budget alert stop spending?",
    "No. It notifies you. Stopping needs a separate action or a spend limit.",
  ],
  [
    "egress",
    "Which data transfer is usually free?",
    "Data coming in from the internet. Data going out and between Regions is charged.",
  ],
  [
    "tags",
    "Cost allocation tags",
    "Labels that, once activated, group costs by project, team or environment.",
  ],
  [
    "support",
    "AWS Support plans in 2027",
    "Basic, Business Support+, Enterprise and Unified Operations.",
  ],
  [
    "lbs",
    "Application vs Network Load Balancer",
    "Application: HTTP, routes by path or host. Network: TCP and UDP connections at very high rates.",
  ],
  [
    "asg",
    "Auto Scaling group",
    "Keeps instances between a minimum and a maximum, and replaces any that fail.",
  ],
  [
    "ttl",
    "Time to live (TTL) in DNS",
    "How long a resolver may reuse an answer before it asks again.",
  ],
  [
    "routing",
    "Failover, weighted and latency routing",
    "Failover uses a standby. Weighted splits traffic. Latency picks the Region with the best latency.",
  ],
  [
    "images",
    "Container image vs container",
    "The image is the stored package. A container is a running copy of it.",
  ],
  [
    "push",
    "SQS vs SNS",
    "SQS: a worker pulls each message from a queue. SNS: every subscriber is pushed a copy.",
  ],
  [
    "dlq",
    "Dead-letter queue",
    "Where messages go after failing too many times, so you can inspect them.",
  ],
  [
    "transit",
    "Encryption at rest vs in transit",
    "At rest: stored data. In transit: data moving across a network, for example with HTTPS.",
  ],
  [
    "whowhat",
    "CloudTrail vs Config",
    "CloudTrail: who called which API. Config: how a resource was set up and whether it follows your rules.",
  ],
  [
    "line",
    "Direct Connect vs Site-to-Site VPN",
    "Direct Connect: a private line, not encrypted by default. VPN: an encrypted tunnel over the internet.",
  ],
  [
    "lake",
    "Data lake vs data warehouse",
    "A lake keeps raw files of any kind, often in S3. A warehouse such as Redshift holds structured data ready for analysis.",
  ],
  [
    "rag",
    "Retrieval augmented generation (RAG)",
    "Find relevant documents first, then give them to the model with the question.",
  ],
];
export const cards = [
  ...ideas.map(([id, front, back]) => ({
    id: "i-" + id,
    front,
    back,
    extra: "",
  })),
  ...services.map((s) => ({
    id: "s-" + s.name,
    front: s.what,
    back: s.name,
    extra: s.when,
  })),
];
export type Flashcard = (typeof cards)[number];

// Days until a card returns. "Good" moves one step up and "again" starts over.
const gaps = [0, 1, 3, 7, 16, 35, 90];
export const NEW_PER_DAY = 10;
export function grade(
  card: Card | undefined,
  rating: "again" | "good" | "easy",
  now: number,
): Card {
  const step =
    rating === "again"
      ? 0
      : Math.min(
          gaps.length - 1,
          (card?.step ?? 0) + (rating === "easy" ? 2 : 1),
        );
  return {
    step,
    due: day(+addDays(now, gaps[step])),
    first: card?.first ?? day(now),
    at: now,
  };
}
export const wait = (
  card: Card | undefined,
  rating: "again" | "good" | "easy",
) => gaps[grade(card, rating, 0).step];

// Cards due for review, oldest first, then a few new ones. A forgotten card
// goes to the back of the pile.
export function queue(s: Study, now: number, extra = 0) {
  const today = day(now);
  const due = cards
    .filter((c) => s.cards[c.id] && s.cards[c.id].due <= today)
    .sort((a, b) => s.cards[a.id].at - s.cards[b.id].at);
  const started = Object.values(s.cards).filter(
    (c) => c.first === today,
  ).length;
  const fresh = cards
    .filter((c) => !s.cards[c.id])
    .slice(0, Math.max(0, NEW_PER_DAY + extra - started));
  return { due, fresh };
}
