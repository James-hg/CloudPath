// The services named in the Cloud Practitioner exam guide (version 1.3, October 2026).
// Each row: name, what it does, when to reach for it, page on aws.amazon.com.
type Row = [string, string, string, string];
const groups: Record<string, Row[]> = {
  Compute: [
    [
      "Amazon EC2",
      "Virtual machines you configure and patch yourself.",
      "You need control of the operating system or a long-running server.",
      "ec2",
    ],
    [
      "AWS Lambda",
      "Runs your code in response to events without servers to manage.",
      "Work is short, event-driven and uneven, such as resizing uploads.",
      "lambda",
    ],
    [
      "AWS Fargate",
      "Runs containers without you managing the machines beneath them.",
      "You have containers but do not want to patch a cluster of instances.",
      "fargate",
    ],
    [
      "AWS Elastic Beanstalk",
      "Deploys a web app from your code and sets up servers, scaling and load balancing.",
      "You want a standard web stack quickly and still want access to its parts.",
      "elasticbeanstalk",
    ],
    [
      "Amazon Lightsail",
      "Simple virtual servers and websites sold as predictable monthly bundles.",
      "A small site or test project needs one easy bill.",
      "lightsail",
    ],
    [
      "AWS Batch",
      "Queues batch jobs and provisions the compute to run them.",
      "Many long or heavy jobs can wait their turn, such as simulations.",
      "batch",
    ],
    [
      "AWS Outposts",
      "AWS-managed hardware installed in your own building.",
      "Data or latency rules keep a workload on site but you want AWS services.",
      "outposts",
    ],
    [
      "AWS Auto Scaling",
      "Adjusts capacity across several services to match demand.",
      "Load changes and you want to pay for only what is needed.",
      "autoscaling",
    ],
  ],
  Containers: [
    [
      "Amazon ECS",
      "AWS's own service for running and scheduling containers.",
      "You want containers with less to learn than Kubernetes.",
      "ecs",
    ],
    [
      "Amazon EKS",
      "Managed Kubernetes.",
      "Your team already uses Kubernetes or needs its tools.",
      "eks",
    ],
    [
      "Amazon ECR",
      "A private registry that stores container images.",
      "ECS, EKS or Lambda needs somewhere to pull images from.",
      "ecr",
    ],
  ],
  Storage: [
    [
      "Amazon S3",
      "Object storage: files with keys, kept in buckets.",
      "Images, backups, logs, static sites or data lakes.",
      "s3",
    ],
    [
      "Amazon S3 Glacier",
      "Low-cost S3 storage classes for archives.",
      "Data is rarely read and must be kept for months or years.",
      "s3/storage-classes/glacier",
    ],
    [
      "Amazon EBS",
      "Block volumes that act as disks for EC2 instances.",
      "An instance needs a persistent disk in the same Availability Zone.",
      "ebs",
    ],
    [
      "Amazon EFS",
      "A shared Linux file system that grows on its own.",
      "Many instances or containers must read and write the same files.",
      "efs",
    ],
    [
      "Amazon FSx",
      "Managed file systems such as Windows File Server and Lustre.",
      "An application expects a specific file system.",
      "fsx",
    ],
    [
      "AWS Storage Gateway",
      "Connects on-premises applications to cloud storage with a local cache.",
      "Existing servers should keep using file or tape interfaces.",
      "storagegateway",
    ],
    [
      "AWS Backup",
      "Schedules and manages backups across services from one place.",
      "You need one backup policy for disks, databases and file systems.",
      "backup",
    ],
    [
      "AWS Elastic Disaster Recovery",
      "Continuously replicates servers so they can be launched in AWS after a failure.",
      "A server must be running again within minutes of a disaster.",
      "disaster-recovery",
    ],
  ],
  Databases: [
    [
      "Amazon RDS",
      "Managed relational databases such as MySQL and PostgreSQL.",
      "You need SQL and joins without maintaining the database server.",
      "rds",
    ],
    [
      "Amazon Aurora",
      "A relational database built by AWS, compatible with MySQL and PostgreSQL.",
      "RDS fits but you need more throughput and storage that spans zones.",
      "rds/aurora",
    ],
    [
      "Amazon DynamoDB",
      "A serverless key-value and document database.",
      "You look items up by key at any scale with steady low latency.",
      "dynamodb",
    ],
    [
      "Amazon ElastiCache",
      "An in-memory cache.",
      "Repeated reads are slowing a database down.",
      "elasticache",
    ],
    [
      "Amazon DocumentDB",
      "A managed document database that works with MongoDB tools.",
      "An application already stores JSON documents using MongoDB drivers.",
      "documentdb",
    ],
    [
      "Amazon Neptune",
      "A graph database.",
      "Relationships are the question, such as friends of friends or fraud rings.",
      "neptune",
    ],
  ],
  Networking: [
    [
      "Amazon VPC",
      "Your own isolated network inside AWS.",
      "Almost always. It holds subnets, route tables and gateways.",
      "vpc",
    ],
    [
      "Amazon Route 53",
      "DNS and domain registration.",
      "A name must lead users to a healthy endpoint.",
      "route53",
    ],
    [
      "Amazon CloudFront",
      "A content delivery network that caches near users.",
      "Visitors around the world load the same files or pages.",
      "cloudfront",
    ],
    [
      "Amazon API Gateway",
      "A front door for APIs: routing, throttling and authorization.",
      "Clients call Lambda or other backends over HTTP.",
      "api-gateway",
    ],
    [
      "AWS Global Accelerator",
      "Two fixed IP addresses that carry traffic over the AWS network.",
      "Users far away need a faster path to TCP or UDP apps that cannot be cached.",
      "global-accelerator",
    ],
    [
      "AWS Direct Connect",
      "A private physical link from your site to AWS.",
      "You need steady bandwidth and can wait for it to be installed.",
      "directconnect",
    ],
    [
      "AWS VPN",
      "Encrypted tunnels over the internet. Site-to-Site joins networks and Client VPN joins people.",
      "You need a private connection soon or as a backup to Direct Connect.",
      "vpn",
    ],
    [
      "AWS Transit Gateway",
      "A hub that connects many VPCs and on-premises networks.",
      "Connecting every network to every other has become unmanageable.",
      "transit-gateway",
    ],
    [
      "AWS PrivateLink",
      "Private access to a service without crossing the public internet.",
      "A private subnet must reach a service or partner API.",
      "privatelink",
    ],
  ],
  Security: [
    [
      "AWS IAM",
      "Users, groups, roles and policies that decide who can do what in an account.",
      "Always. Prefer roles and least privilege.",
      "iam",
    ],
    [
      "AWS IAM Identity Center",
      "One sign-in for staff across many AWS accounts.",
      "People need access to several accounts without separate users.",
      "iam/identity-center",
    ],
    [
      "Amazon Cognito",
      "Sign-up and sign-in for the users of your own app.",
      "Customers, not staff, need accounts.",
      "cognito",
    ],
    [
      "AWS KMS",
      "Creates and controls encryption keys used by other services.",
      "Data at rest needs encryption with controlled, logged key use.",
      "kms",
    ],
    [
      "AWS CloudHSM",
      "Dedicated hardware modules for keys that only you control.",
      "A rule demands single-tenant key hardware.",
      "cloudhsm",
    ],
    [
      "AWS Secrets Manager",
      "Stores passwords and API keys and can rotate them.",
      "An app needs a database password that should not live in code.",
      "secrets-manager",
    ],
    [
      "AWS Certificate Manager",
      "Issues and renews TLS certificates.",
      "A load balancer or CloudFront site needs HTTPS.",
      "certificate-manager",
    ],
    [
      "Amazon GuardDuty",
      "Watches logs and activity for signs of threats.",
      "You want alerts about unusual or malicious behavior.",
      "guardduty",
    ],
    [
      "Amazon Inspector",
      "Scans instances, container images and functions for known vulnerabilities.",
      "You need to know which software requires patching.",
      "inspector",
    ],
    [
      "Amazon Macie",
      "Finds sensitive data such as personal details in S3.",
      "You must know which buckets hold private information.",
      "macie",
    ],
    [
      "AWS Security Hub",
      "Collects and prioritizes security findings in one view.",
      "Several security tools and accounts need a single dashboard.",
      "security-hub",
    ],
    [
      "Amazon Detective",
      "Helps trace the cause of a security finding.",
      "GuardDuty raised an alert and you need the story behind it.",
      "detective",
    ],
    [
      "AWS Shield",
      "Protection against DDoS attacks. Standard is included for everyone.",
      "Always on. Consider Advanced for critical public apps.",
      "shield",
    ],
    [
      "AWS WAF",
      "Filters web requests by rules, such as blocking SQL injection.",
      "A public web app or API needs protection at the HTTP level.",
      "waf",
    ],
    [
      "AWS Firewall Manager",
      "Applies WAF, Shield and firewall rules across accounts.",
      "An organization needs the same protection everywhere.",
      "firewall-manager",
    ],
    [
      "AWS Artifact",
      "Downloads AWS compliance reports and agreements.",
      "An auditor asks for AWS's SOC or ISO reports.",
      "artifact",
    ],
    [
      "AWS Directory Service",
      "Managed Microsoft Active Directory.",
      "Windows workloads need a directory or a link to your existing one.",
      "directoryservice",
    ],
    [
      "AWS Resource Access Manager",
      "Shares resources such as subnets with other accounts.",
      "Accounts should use one resource instead of copying it.",
      "ram",
    ],
  ],
  Management: [
    [
      "Amazon CloudWatch",
      "Metrics, logs, dashboards and alarms.",
      "You ask how a system is performing or want an alert.",
      "cloudwatch",
    ],
    [
      "AWS CloudTrail",
      "Records API calls: who did what, when and from where.",
      "You ask who changed or deleted something.",
      "cloudtrail",
    ],
    [
      "AWS Config",
      "Tracks how resources are configured over time and checks rules.",
      "You ask what a setting was last week or whether it follows policy.",
      "config",
    ],
    [
      "AWS CloudFormation",
      "Creates resources from a template.",
      "An environment must be repeatable and reviewed like code.",
      "cloudformation",
    ],
    [
      "AWS Systems Manager",
      "Tools to patch, configure and connect to servers.",
      "You manage many instances or want shell access without open ports.",
      "systems-manager",
    ],
    [
      "AWS Organizations",
      "Groups accounts for shared billing and guardrails.",
      "A company has more than one account.",
      "organizations",
    ],
    [
      "AWS Control Tower",
      "Sets up a well-governed multi-account environment.",
      "You are starting many accounts and want sensible defaults.",
      "controltower",
    ],
    [
      "AWS Trusted Advisor",
      "Checks an account for cost, security, performance and limit issues.",
      "You want a list of quick improvements.",
      "premiumsupport/technology/trusted-advisor",
    ],
    [
      "AWS Compute Optimizer",
      "Recommends better sizes for compute based on usage.",
      "Instances may be too large or too small.",
      "compute-optimizer",
    ],
    [
      "AWS Health Dashboard",
      "Shows AWS service events and those affecting your account.",
      "Something is failing and it might not be your code.",
      "premiumsupport/technology/aws-health-dashboard",
    ],
    [
      "AWS Service Catalog",
      "A menu of approved products teams can launch.",
      "Teams should serve themselves within company rules.",
      "servicecatalog",
    ],
    [
      "AWS License Manager",
      "Tracks software licenses across AWS and on site.",
      "You bring licenses with limits on cores or servers.",
      "license-manager",
    ],
    [
      "Service Quotas",
      "Views and raises account limits.",
      "A launch will need more than the default allowance.",
      "",
    ],
    [
      "AWS Well-Architected Tool",
      "Reviews a workload against the six pillars.",
      "A design needs a structured review.",
      "well-architected-tool",
    ],
    [
      "AWS Management Console",
      "The website for working with AWS.",
      "You are exploring or doing something once.",
      "console",
    ],
  ],
  Integration: [
    [
      "Amazon SQS",
      "A queue that holds messages until a consumer processes them.",
      "One part of a system should keep working while another is slow or down.",
      "sqs",
    ],
    [
      "Amazon SNS",
      "Publishes one message to many subscribers.",
      "One event must reach several systems or people at once.",
      "sns",
    ],
    [
      "Amazon EventBridge",
      "Routes events between apps by rules, and runs schedules.",
      "Services should react to events without knowing about each other.",
      "eventbridge",
    ],
    [
      "AWS Step Functions",
      "Coordinates several steps with retries and branches.",
      "A process has an order, waits or error handling.",
      "step-functions",
    ],
  ],
  Analytics: [
    [
      "Amazon Athena",
      "Runs SQL directly on files in S3.",
      "You have an occasional question about data already in a bucket.",
      "athena",
    ],
    [
      "Amazon Redshift",
      "A data warehouse for large analytical queries.",
      "Analysts repeatedly query years of structured data.",
      "redshift",
    ],
    [
      "AWS Glue",
      "Prepares and catalogs data (extract, transform, load).",
      "Raw data must be cleaned before analysis.",
      "glue",
    ],
    [
      "Amazon Kinesis",
      "Collects and processes streaming data.",
      "Clicks or sensor readings arrive constantly and matter now.",
      "kinesis",
    ],
    [
      "Amazon EMR",
      "Runs big data frameworks such as Apache Spark.",
      "You already have Spark or Hadoop jobs.",
      "emr",
    ],
    [
      "Amazon OpenSearch Service",
      "Searches and analyzes text and logs.",
      "Users need full-text search or you explore many logs.",
      "opensearch-service",
    ],
    [
      "Amazon Quick",
      "Dashboards and business intelligence, formerly QuickSight.",
      "Business users need charts and answers from data.",
      "quick",
    ],
  ],
  "Machine learning": [
    [
      "Amazon SageMaker AI",
      "Builds, trains and deploys your own models.",
      "A ready-made AI service does not fit.",
      "sagemaker/ai",
    ],
    [
      "Amazon Rekognition",
      "Analyzes images and video.",
      "Find objects, text or faces in pictures.",
      "rekognition",
    ],
    [
      "Amazon Textract",
      "Extracts text, tables and forms from scanned documents.",
      "Turn paper forms or receipts into data.",
      "textract",
    ],
    [
      "Amazon Comprehend",
      "Finds meaning in text, such as sentiment and names.",
      "Sort thousands of reviews by mood.",
      "comprehend",
    ],
    [
      "Amazon Lex",
      "Builds chatbots with voice and text.",
      "Customers should ask questions in conversation.",
      "lex",
    ],
    [
      "Amazon Polly",
      "Turns text into speech.",
      "An app should read articles aloud.",
      "polly",
    ],
    [
      "Amazon Transcribe",
      "Turns speech into text.",
      "Recordings need captions or a transcript.",
      "transcribe",
    ],
    [
      "Amazon Translate",
      "Translates text between languages.",
      "Content should be available in other languages.",
      "translate",
    ],
    [
      "Amazon Q",
      "An AI assistant for work and software development.",
      "Staff ask questions of company data or developers want help on AWS.",
      "q",
    ],
  ],
  "Developer tools": [
    [
      "AWS CLI",
      "Runs AWS operations from a terminal.",
      "You repeat a task or put it in a shell script.",
      "cli",
    ],
    [
      "AWS CodeBuild",
      "Compiles code and runs tests.",
      "Each commit needs a build without a build server to maintain.",
      "codebuild",
    ],
    [
      "AWS CodePipeline",
      "Moves a change through build, test and deploy stages.",
      "Releases should happen the same way every time.",
      "codepipeline",
    ],
    [
      "AWS X-Ray",
      "Traces a request through the parts of an application.",
      "A request is slow and you must find which step is to blame.",
      "xray",
    ],
    [
      "AWS Amplify",
      "Builds and hosts web and mobile frontends.",
      "A frontend developer wants hosting and a backend quickly.",
      "amplify",
    ],
  ],
  "Cost & support": [
    [
      "AWS Budgets",
      "Sets a cost or usage target and alerts you about it.",
      "You want a warning before spending passes a limit.",
      "aws-cost-management/aws-budgets",
    ],
    [
      "AWS Cost Explorer",
      "Charts past spending and forecasts the next months.",
      "You ask where last month's money went.",
      "aws-cost-management/aws-cost-explorer",
    ],
    [
      "AWS Cost and Usage Reports",
      "The most detailed billing data, delivered to S3.",
      "You analyze costs line by line.",
      "aws-cost-management/aws-cost-and-usage-reporting",
    ],
    [
      "AWS Marketplace",
      "Software from other vendors, billed through AWS.",
      "You want a third-party firewall or tool on your AWS bill.",
      "marketplace",
    ],
    [
      "AWS Support",
      "Plans for technical help: Basic, Business Support+, Enterprise and Unified Operations.",
      "You need engineers on call or a technical account manager.",
      "premiumsupport",
    ],
  ],
  Migration: [
    [
      "AWS Application Migration Service",
      "Moves servers to AWS with little change (rehosting).",
      "Lift and shift a server with a short cutover.",
      "application-migration-service",
    ],
    [
      "AWS DMS",
      "Migrates databases while the source keeps running.",
      "A database must move with minimal downtime.",
      "dms",
    ],
    [
      "AWS Schema Conversion Tool",
      "Converts a schema from one database engine to another.",
      "You are moving from Oracle to PostgreSQL, for example.",
      "dms/schema-conversion-tool",
    ],
    [
      "AWS Migration Hub",
      "Tracks migration progress in one place.",
      "Several migration tools need a single view.",
      "migration-hub",
    ],
    [
      "AWS Application Discovery Service",
      "Collects details about on-premises servers and their dependencies.",
      "You must know what you have before planning a move.",
      "application-discovery",
    ],
    [
      "Migration Evaluator",
      "Builds a business case by estimating the cost of running in AWS.",
      "Leaders ask what a move would cost.",
      "migration-evaluator",
    ],
  ],
  "Business & devices": [
    [
      "Amazon Connect",
      "A cloud contact center.",
      "Agents answer customer calls and chats.",
      "connect",
    ],
    [
      "Amazon SES",
      "Sends email at scale.",
      "An app sends receipts or newsletters.",
      "ses",
    ],
    [
      "Amazon WorkSpaces",
      "Full virtual desktops.",
      "Remote staff need a managed computer they can reach from anywhere.",
      "workspaces",
    ],
    [
      "Amazon WorkSpaces Secure Browser",
      "A managed browser for internal websites.",
      "Staff need web tools only, without a full desktop.",
      "workspaces/secure-browser",
    ],
    [
      "Amazon AppStream 2.0",
      "Streams a single desktop application to a browser.",
      "Students need one heavy program without installing it.",
      "appstream2",
    ],
    [
      "AWS IoT Core",
      "Connects devices to the cloud and exchanges messages with them.",
      "Sensors report readings and receive commands.",
      "iot-core",
    ],
  ],
};
export const categories = Object.keys(groups);
export const services = categories.flatMap((category) =>
  groups[category].map(([name, what, when, page]) => ({
    name,
    // "Amazon S3" and "AWS Lambda" are both found and sorted by their short name.
    short: name.replace(/^(Amazon|AWS) /, ""),
    category,
    what,
    when,
    url: page
      ? "https://aws.amazon.com/" + page + "/"
      : "https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html",
  })),
);
export type Service = (typeof services)[number];

// The exam guide still uses these older names.
export const renamed: Record<string, string> = {
  "AWS Application Discovery Service":
    "AWS now presents this as part of AWS Transform.",
  "AWS Migration Hub": "AWS now presents this as part of AWS Transform.",
  "AWS Application Migration Service": "AWS now calls this AWS Transform MGN.",
  "AWS X-Ray": "AWS now presents tracing as part of CloudWatch.",
  "Amazon AppStream 2.0": "AWS now calls this Amazon WorkSpaces applications.",
  "Amazon Q":
    "Amazon Q Business is closed to new customers. AWS suggests Amazon Quick.",
};

// Pairs that are easy to mix up in the exam and in design discussions.
export const mixups: [string, string][] = [
  [
    "Security group vs network ACL",
    "A security group protects a network interface, only allows, and remembers connections. A network ACL protects a whole subnet, can also deny, and checks replies separately.",
  ],
  [
    "CloudWatch vs CloudTrail vs Config",
    "CloudWatch: how is it performing? CloudTrail: who did it? Config: what did it look like, and is that allowed?",
  ],
  [
    "GuardDuty vs Inspector vs Macie",
    "GuardDuty spots suspicious activity. Inspector finds vulnerable software. Macie finds sensitive data in S3.",
  ],
  [
    "Shield vs WAF",
    "Shield absorbs floods of traffic (DDoS). WAF inspects individual web requests.",
  ],
  [
    "SQS vs SNS vs EventBridge",
    "SQS holds work for one consumer to pull. SNS pushes a copy to every subscriber. EventBridge routes events by matching rules.",
  ],
  [
    "EBS vs EFS vs S3",
    "EBS is a disk for an instance. EFS is a folder many machines share. S3 stores objects reached through an API.",
  ],
  [
    "Multi-AZ vs read replica",
    "Multi-AZ keeps a standby for failover. A read replica serves extra reads.",
  ],
  [
    "Budgets vs Cost Explorer vs Pricing Calculator",
    "Pricing Calculator estimates before you build. Budgets warn as you spend. Cost Explorer explains what you spent.",
  ],
  [
    "IAM Identity Center vs Cognito",
    "Identity Center signs your staff in to AWS accounts. Cognito signs customers in to your app.",
  ],
  [
    "CloudFront vs Global Accelerator",
    "CloudFront caches content near users. Global Accelerator speeds up the network path without caching.",
  ],
  [
    "Direct Connect vs VPN",
    "Direct Connect is a private physical link that takes time to install. A VPN is an encrypted tunnel over the internet, ready quickly.",
  ],
  [
    "KMS vs CloudHSM",
    "KMS is a managed service for keys that integrates widely. CloudHSM is dedicated hardware you administer.",
  ],
  [
    "Secrets Manager vs Parameter Store",
    "Both store settings securely. Secrets Manager adds built-in rotation. Parameter Store is part of Systems Manager and suits plain configuration.",
  ],
  [
    "Role vs user",
    "A user is a long-term identity. A role is assumed for a while and gives temporary credentials.",
  ],
];
