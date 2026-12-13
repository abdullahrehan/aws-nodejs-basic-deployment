# Automated CI/CD Pipeline with AWS ECS & Docker

![AWS](https://img.shields.io/badge/AWS-Cloud-232F3E?logo=amazonwebservices&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerization-2496ED?logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088FF?logo=githubactions&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![Status](https://img.shields.io/badge/Status-In_Development-orange)

## Overview

A hands-on DevOps project designed to build an automated delivery pipeline for a containerized Node.js application on AWS. The project focuses on cloud infrastructure provisioning, container orchestration, secure authentication, automated testing, networking, and deployment reliability.

The application is intentionally lightweight, allowing the infrastructure and software delivery lifecycle to remain the primary focus.

## Architecture

```mermaid
flowchart TD
    Dev[Developer] -->|Push to master| GH[GitHub Actions]
    GH --> Test[Automated tests]
    Test --> Build[Docker build]
    GH -. OIDC .-> STS[AWS STS / IAM role]
    Build -->|Push versioned image| ECR[Amazon ECR]
    GH -->|Register revision and update service| ECS[Amazon ECS Service]
    ECR -->|Pull image| Task[Fargate task]
    ECS --> Task
    User[Client] --> ALB[Application Load Balancer]
    ALB --> TG[IP Target Group]
    TG -->|HTTP 3000| Task
    Task --> Logs[Amazon CloudWatch Logs]
```

The diagram represents the intended end-to-end architecture. Automated AWS authentication and deployment validation are currently in progress.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Node.js 24 / Express.js | Lightweight HTTP application and health endpoint |
| Node.js test runner / Supertest | Automated endpoint testing |
| Docker | Reproducible container images |
| Amazon ECR | Private container image registry |
| Amazon ECS / AWS Fargate | Managed container orchestration and serverless compute |
| Application Load Balancer | HTTP traffic routing and target health checks |
| Amazon VPC | Network isolation, subnets and routing |
| AWS IAM / STS / OIDC | Role-based access and temporary CI/CD credentials |
| GitHub Actions | Automated build, test and deployment workflow |
| Amazon CloudWatch | Centralized application logging |
| Terraform | Planned infrastructure as code |

## AWS Infrastructure

| Resource | Configuration |
| --- | --- |
| Region | `us-east-1` |
| VPC | `devops-vpc` — `10.0.0.0/16` |
| Public subnets | `10.0.1.0/24`, `10.0.2.0/24` across two Availability Zones |
| ECR repository | `aws-devops-app` |
| ECS cluster | `devops-cluster` |
| ECS service | `devops-service` |
| Task definition | `aws-devops-task` |
| Container | `devops-container` |
| Task resources | 0.25 vCPU, 512 MiB memory |
| Load balancer | `devops-alb` — internet-facing, HTTP port 80 |
| Target group | `devops-tg` — IP targets, port 3000 |
| Health check | `/health` |
| Log group | `/ecs/aws-devops-app` — 7-day retention |

### Network and traffic flow

```mermaid
flowchart TD
    Internet[Internet] --> IGW[Internet Gateway]
    subgraph VPC[Custom VPC - 10.0.0.0/16]
        ALB[ALB - spans two public subnets]
        subgraph A[Public subnet A - 10.0.1.0/24]
            T1[Fargate task - example placement]
        end
        subgraph B[Public subnet B - 10.0.2.0/24]
            T2[Alternative task placement]
        end
        ALB -->|TCP 3000| T1
        ALB -.->|TCP 3000| T2
    end
    IGW --> ALB
```

The service is configured for one desired task. Two subnets provide placement options, not two continuously running replicas. Tasks use public IP addresses for outbound connectivity without a NAT gateway; inbound application traffic is restricted to the load balancer security group.

## CI/CD Workflow

The workflow is defined in `.github/workflows/deploy.yaml` and is triggered by pushes to `master` or manual dispatch.

1. Check out the source code and configure Node.js.
2. Install dependencies using `npm ci`.
3. Execute automated tests using `npm test`.
4. Request temporary AWS credentials using GitHub OIDC and an IAM role.
5. Authenticate Docker with Amazon ECR.
6. Build and push a uniquely tagged container image.
7. Render the ECS task definition with the new image URI.
8. Register the task definition revision and update the ECS service.
9. Wait for ECS service stability.

Image tags combine the Git commit SHA, workflow run ID and run attempt to support traceability and avoid collisions with immutable ECR tags.

## Security and Reliability

- Non-root container execution using the `node` user.
- Private ECR repository with immutable image tags.
- GitHub OIDC authentication designed to avoid long-lived AWS access keys in GitHub.
- IAM trust restricted to the deployment repository and branch.
- Scoped deployment permissions and a separate ECS task execution role.
- Dedicated security groups for the load balancer and ECS tasks.
- Application and load balancer health checks.
- Rolling deployment with ECS deployment circuit breaker and rollback configured; failure recovery testing is pending.
- CloudWatch logging for operational troubleshooting.

This is a learning environment, not a production-hardened system. HTTPS, private workload subnets and additional monitoring are potential production improvements.

## Getting Started

### Prerequisites

- Node.js 24 and npm
- Docker
- Git
- AWS CLI and an AWS account for cloud deployment

### Run locally

```bash
git clone https://github.com/abdullahrehan/aws-nodejs-basic-deployment.git
cd aws-nodejs-basic-deployment
npm ci
npm test
npm start
```

The application is available at `http://localhost:3000`.

### Run with Docker

```bash
docker build -t aws-devops-app:v1.0.0 .
docker run --rm -p 3000:3000 --name devops-container aws-devops-app:v1.0.0
```

### API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/` | Application information and version |
| GET | `/health` | Health status, uptime and timestamp |

```bash
curl http://localhost:3000/
curl http://localhost:3000/health
```

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yaml
├── app.js
├── server.js
├── app.test.js
├── Dockerfile
├── .dockerignore
├── package.json
├── package-lock.json
├── task-definition.json
└── README.md
```

## Deployment Configuration

Configure the following repository variables under **Settings → Secrets and variables → Actions → Variables**.

| Variable | Value / example |
| --- | --- |
| `AWS_ROLE_ARN` | ARN of the GitHub Actions deployment role |
| `AWS_REGION` | `us-east-1` |
| `ECR_REPOSITORY` | `aws-devops-app` |
| `ECS_CLUSTER` | `devops-cluster` |
| `ECS_SERVICE` | `devops-service` |
| `CONTAINER_NAME` | `devops-container` |

The AWS infrastructure, IAM OIDC provider, deployment role and task execution role must exist before the workflow can deploy. The task definition must reference the appropriate execution role and container configuration for the target AWS account.

After configuration, push to `master` to trigger the workflow:

```bash
git push origin master
```

## Cost Optimization

The infrastructure is designed for low-cost experimentation using small Fargate tasks, a single desired replica, no NAT gateway, limited log retention and no unnecessary auxiliary services. Public IPv4 addresses, Fargate, ECR, CloudWatch and the ALB may incur charges depending on usage and account eligibility. Monitor AWS Budgets and remove unused resources after testing.

## Project Status and Roadmap

- [x] Develop minimal Express application and health endpoint
- [x] Implement automated endpoint tests
- [x] Containerize application and run locally
- [x] Create ECR repository and push container image
- [x] Configure custom VPC, subnets and security groups
- [x] Configure ECS Fargate, ALB and CloudWatch logging
- [x] Define GitHub Actions CI/CD workflow
- [ ] Resolve OIDC role-assumption error and validate automated deployment
- [ ] Verify deployed application version and public health endpoint after CI/CD runs
- [ ] Simulate failed deployment and demonstrate rollback
- [ ] Provision infrastructure using Terraform
- [ ] Add deployment evidence and architecture documentation

## Author

**Muhammad Abdullah Rehan** — Software Engineer | Cloud & DevOps Engineering Enthusiast

[GitHub Profile](https://github.com/abdullahrehan)
