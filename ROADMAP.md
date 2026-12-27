# AWS study roadmap

A free-first, hands-on path from cloud basics to a small portfolio project. Designed for someone with programming experience who is new to AWS. The schedule is flexible: aim for 4–6 hours per week for about 10 weeks, and take longer whenever a topic needs it. No certification or paid subscription is required.

This standalone plan covers the first ten weeks. CloudPath also includes six weeks of exam review.

## How to study

1. Use the primary resource for the week. Use the video as an alternative or supplement, not a second mandatory course.
2. Complete the hands-on exercise in AWS Educate where available. Write a short explanation in your own words, including what you built and what confused you.
3. Answer the checkpoint without looking at your notes.
4. Mark the checkbox when you can explain the checkpoint and have finished the exercise. Repeat or stretch a week as needed.

## Before using AWS: keep it free

- [AWS Educate](https://aws.amazon.com/education/awseducate/) provides free beginner labs without a credit card or a personal AWS account. Start there. Its training sandbox is separate from a personal AWS account; follow its session and access rules.
- Check what your education access actually includes: AWS Educate, an instructor-led AWS Academy course, a Skill Builder subscription, or AWS credits are different things. Do not assume credits transfer between them. [AWS Academy FAQ](https://aws.amazon.com/training/awsacademy/faq/).
- If you already have a personal AWS account, check its **plan, billing, credits, expiry, and available services** before deploying anything. Account terms depend on when and how you signed up. AWS currently offers eligible new accounts a free plan with credits and a limited lifetime; see the [current Free Tier details](https://aws.amazon.com/free/) and [FAQ](https://aws.amazon.com/free/free-tier-faqs/). Do not upgrade or activate paid-only services if your goal is zero spend. As checked in December 2026, the free plan gives up to US$200 in credits and ends after 6 months or when the credits run out. The account is then suspended and its data is kept for 90 days.
- Before using a personal account, enable MFA on the root user, avoid using it for daily work, and use least-privilege identities. Set a small monthly cost budget and alerts, and check billing and credits regularly. **Alerts are not spending caps** and may arrive late. Accounts on the paid plan can also set a monthly spend limit (from US$20, as of December 2026), which pauses the project when it is reached. [AWS budget guidance](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-best-practices.html).
- Before each lab, check every service's pricing, region, free allowance, and cleanup instructions. Free-tier eligible does not guarantee a $0 bill. Delete resources when finished and check for leftover storage, IP addresses, databases, and other resources in the region used. Avoid NAT gateways, load balancers, and always-on databases in a personal account until you understand their cost.
- Never commit credentials, access keys, or private information to this folder or a repository. Use temporary credentials and an appropriate identity whenever possible.

## Core path

### Week 1 — Cloud fundamentals

- [ ] Learn cloud vs. on-premises, regions and Availability Zones, shared responsibility, scalability, and pay-as-you-go pricing.
- [ ] Start [AWS Cloud Practitioner Essentials](https://aws.amazon.com/training/digital/aws-cloud-practitioner-essentials/) in Skill Builder; complete its introductory modules. A free account may be needed.
- [ ] Browse [AWS Educate](https://aws.amazon.com/education/awseducate/) and find its introductory and cost-estimation material.
- [ ] Write a paragraph explaining why a company might choose the cloud and what it still needs to secure.

**Checkpoint:** Explain the difference between a region and an Availability Zone, and give one AWS responsibility and one customer responsibility.

### Week 2 — Identity, security, and billing

- [ ] Continue Cloud Practitioner Essentials: security, IAM, pricing and billing.
- [ ] Learn users, roles, policies, permissions, MFA, and least privilege. Read [IAM introduction](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html).
- [ ] In a sandbox, inspect the available identity and permissions information; if an identity lab is available, complete it. Do not change permissions outside a sandbox without understanding the effects.
- [ ] Sketch a policy's purpose in plain English and identify who or what should assume a role.

**Checkpoint:** When would an application use an IAM role, and why should it have only the permissions it needs?

### Week 3 — Compute and networking

- [ ] Learn EC2, instance types, virtual machines, VPCs, subnets, routing, security groups, and the difference between public and private IPs.
- [ ] Complete Educate's **Getting Started with Compute** and **Getting Started with Networking** labs, if available in your account.
- [ ] Draw a simple request path from a browser to a web server and label the relevant network boundaries.

**Checkpoint:** What does a security group control, and why does placing a server in a VPC not automatically make it publicly reachable?

### Week 4 — Storage and databases

- [ ] Learn S3 buckets and objects, block vs. object storage, and relational vs. NoSQL databases.
- [ ] Complete Educate's **Getting Started with Storage** and **Getting Started with Databases** labs.
- [ ] Choose storage for a photo, an application disk, and a table of orders; explain your choices.

**Checkpoint:** Compare S3, EBS, RDS, and DynamoDB at a high level; explain why S3 data should not be made public by default.

### Week 5 — Serverless and events

- [ ] Learn Lambda, triggers, API Gateway, DynamoDB, and basic event-driven design. Read [Lambda getting started](https://docs.aws.amazon.com/lambda/latest/dg/getting-started.html).
- [ ] If your education account offers a serverless lab, complete it. Otherwise, write a small local function that takes a JSON event and returns a JSON response; sketch how an API could invoke it.
- [ ] Complete the remaining Cloud Practitioner Essentials modules and knowledge checks.

**Checkpoint:** Trace a request from a client through an API to a Lambda function and database. What does AWS manage, and what does your code manage?

### Week 6 — Observability, architecture, and review

- [ ] Learn CloudWatch logs and metrics, monitoring, availability, backups, and cost estimation. Try Educate's cloud operations/cost-estimation lab.
- [ ] Read the [AWS Well-Architected Framework overview](https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html); focus on the pillars rather than memorizing every detail.
- [ ] Draw an architecture for a small application and explain how you would monitor it, control access, and limit costs.
- [ ] Review weak topics and take the official practice question set linked on the [Cloud Practitioner certification page](https://aws.amazon.com/certification/certified-cloud-practitioner/), if available free.

**Checkpoint:** Explain the difference between a log and a metric, and describe how you would investigate a failed request.

### Week 7 — Developer workflow and infrastructure as code

- [ ] Learn what the AWS CLI, SDKs, and infrastructure as code do. Read the [CloudFormation overview](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/Welcome.html).
- [ ] Use your JetBrains IDE to write and test a small local Lambda-style handler. Optionally explore the [AWS Toolkit for JetBrains](https://www.jetbrains.com/devops/amazon-aws/); it is a development aid, and deploying from it can incur AWS charges.
- [ ] Read a small CloudFormation or AWS SAM template and describe the resources and permissions it declares. Do not deploy until you have checked the cost and cleanup steps.

**Checkpoint:** Explain how an SDK differs from the CLI and why defining infrastructure in a template is useful.

### Weeks 8–10 — Build a portfolio project

- [ ] Build a **cloud learning journal**: create and list short study notes. Start with a local version; then use an education sandbox if it supports the services, or a personal account only after checking the cost rules above.
- [ ] Target architecture: a simple frontend → API Gateway → Lambda → DynamoDB. A sandbox may not support all services; in that case, mock unavailable components locally and document that choice.
- [ ] Add input validation, basic error handling, least-privilege permissions, and logging. Test both a successful request and an invalid one.
- [ ] Document the architecture, setup, tests, security decisions, estimated cost assumptions, and exact cleanup steps. Include screenshots with account IDs and sensitive information removed.
- [ ] Clean up all deployed resources and verify billing and remaining resources. Keep the source and documentation so you can explain or rebuild it.

**Optional guided reference:** [AWS Build a Basic Web Application](https://docs.aws.amazon.com/hands-on/latest/build-web-app-s3-lambda-api-gateway-dynamodb/build-web-app-s3-lambda-api-gateway-dynamodb.html). AWS labels it Free Tier eligible; review current services, cost, access, and cleanup yourself before deploying. Adapt it to the journal; the tutorial's stack can differ from the target architecture above.

**Checkpoint:** Give a five-minute walkthrough of your design, request flow, security, cost controls, and one thing you would improve.

### Weeks 11–16 — Remaining exam topics

These are optional unless you want the Cloud Practitioner certification. CloudPath has a lesson, exercise and questions for each. You can take them after week 7 and return to the project later.

- [ ] **Week 11, scaling and delivery:** load balancing and Auto Scaling, Route 53, CloudFront.
- [ ] **Week 12, containers and messaging:** ECS, EKS and Fargate, choosing compute, SQS, SNS and EventBridge.
- [ ] **Week 13, security services:** KMS and Secrets Manager, GuardDuty, Inspector and Macie, CloudTrail and Config.
- [ ] **Week 14, migration and hybrid:** the seven strategies, DMS and server migration, VPN and Direct Connect.
- [ ] **Week 15, data and AI:** Glue, Athena and Redshift, ready-made AI services, SageMaker AI and Bedrock.
- [ ] **Week 16, costs and exam review:** ways to pay for compute, S3 storage classes, Organizations and support plans, a mock exam.

**Checkpoint:** Pick any two services from different weeks and explain which problem each one solves and when you would not use it.

## Resource shelf

- **Main course:** [AWS Cloud Practitioner Essentials](https://aws.amazon.com/training/digital/aws-cloud-practitioner-essentials/) — free foundational course; use throughout weeks 1–6.
- **Hands-on:** [AWS Educate](https://aws.amazon.com/education/awseducate/) — free introductory labs in compute, storage, networking, databases, and cloud operations.
- **Video alternative:** [freeCodeCamp AWS Cloud Practitioner course (CLF-C02)](https://www.youtube.com/watch?v=7HKot-brXFE) — long-form course. Interfaces and pricing change; verify operational details against current AWS documentation.
- **More learning:** [AWS Skill Builder](https://aws.amazon.com/training/digital/) has many free resources, but some labs and features require a subscription. Check the price on each item before enrolling.
- **JetBrains:** Use your education IDE and any courses included in your actual plan to practice Python, JavaScript, or your preferred language. [Student Pack details](https://www.jetbrains.com/academy/student-pack/). Student licenses are for non-commercial educational use.

## After the core path

Choose based on your interests:

- **Software developer:** deepen Lambda, APIs, IAM, SDKs, testing, deployment, and CloudFormation/SAM. Consider the [AWS Developer – Associate](https://aws.amazon.com/certification/certified-developer-associate/) learning objectives.
- **Cloud / DevOps:** deepen Linux, networking, IAM, observability, infrastructure as code, CI/CD, and containers. Consider [Solutions Architect – Associate](https://aws.amazon.com/certification/certified-solutions-architect-associate/) objectives.
- **Still exploring:** review real internship descriptions, identify recurring skills, and pick a second project that demonstrates them.

Certification is optional. AWS lists the Cloud Practitioner exam at **US$100** and associate exams at **US$150**, with local pricing and taxes potentially different. Training and digital course badges are not the same as passing an AWS certification exam. Check for an eligible school voucher before paying. [AWS exam pricing](https://aws.amazon.com/certification/policies/before-testing/).

## Progress and notes

| Week | Status | Date | Notes / questions |
| --- | --- | --- | --- |
| 1 | Not started | | |
| 2 | Not started | | |
| 3 | Not started | | |
| 4 | Not started | | |
| 5 | Not started | | |
| 6 | Not started | | |
| 7 | Not started | | |
| 8–10 | Not started | | |
| 11–16 | Not started | | |

For each study session, record the date, resource and section, 2–3 things learned, one question, and any exercise or cleanup completed.
