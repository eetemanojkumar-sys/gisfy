# GISFY Asset Operations by manoj kumar and team

A geospatial asset registry and field-inspection application built with React, Node.js/Express and PostgreSQL. It supports local Docker Compose and Kubernetes deployment on Amazon EKS.

## Product capabilities

- Create, edit, search, filter and delete infrastructure assets.
- Store asset code, category, status, location, latitude, longitude and description.
- View a schematic Hyderabad coordinate map with selectable asset markers.
- Dashboard counts for total, operational, maintenance and inspection-due assets.
- Record field inspections with inspector, condition and notes.
- PostgreSQL persistence with sample records inserted only when the registry is empty.

This is a working starter product. The map is a schematic coordinate view, not a production GIS basemap. Authentication, roles, real GIS layers, photo uploads and audit logs are future increments.

## Architecture

Browser -> Frontend LoadBalancer Service -> React/Nginx -> backend-service -> Node.js API pods -> postgres Service -> PostgreSQL StatefulSet -> EBS CSI gp3 persistent volume.

Frontend: React 18 + Vite, served by Nginx.
Backend: Express REST API with PostgreSQL driver.
Database: PostgreSQL 16 in a one-replica StatefulSet.
Persistent storage: 10 GiB EBS gp3 PVC.
Kubernetes: Deployments, Services, ConfigMap, Secret, StatefulSet, PVC and health probes.

## Run locally

Requirements: Docker and Docker Compose.

Run: docker compose up --build

Open http://localhost:8080. API direct endpoint: http://localhost:5000/api. Set DB_PASSWORD before starting Compose to override the development password.

## API endpoints

- GET /api — API information
- GET /api/dashboard — dashboard counts and category summary
- GET /api/assets — list assets; supports search and status query parameters
- POST /api/assets — create an asset
- PUT /api/assets/:id — update an asset
- DELETE /api/assets/:id — delete an asset
- GET /api/inspections — list recent inspections
- POST /api/inspections — record an inspection
- GET /health — liveness check
- GET /ready — database readiness check

## EKS prerequisites

1. An EKS cluster with worker nodes.
2. Amazon EBS CSI driver installed and granted AWS permissions through EKS Pod Identity or IRSA.
3. kubectl configured for the cluster.
4. Docker Hub images pushed and accessible by the cluster.
5. AWS load balancer integration available for the frontend LoadBalancer Service.

The gp3 StorageClass uses the EBS CSI provisioner. Do not apply it until the EBS CSI driver is installed. The PostgreSQL StatefulSet is intentionally one replica and is a learning/demo deployment, not highly available production PostgreSQL. EBS volumes are Availability-Zone scoped. Back up important data and test restores.

## Deploy to EKS

Update the image names and tags in k8s/backend.yaml and k8s/frontend.yaml. Create a strong database password locally; do not commit a populated Kubernetes Secret.

Apply resources in this order:
1. kubectl apply -f k8s/namespace.yaml
2. kubectl apply -f k8s/storage.yaml
3. kubectl apply -f k8s/configmap.yaml
4. kubectl create secret generic db-secret -n gisfy-demo --from-literal=DB_PASSWORD='REPLACE_WITH_LONG_RANDOM_PASSWORD'
5. kubectl apply -f k8s/postgres.yaml
6. kubectl rollout status statefulset/postgres -n gisfy-demo
7. kubectl apply -f k8s/backend.yaml
8. kubectl apply -f k8s/frontend.yaml
9. kubectl get pods,svc,pvc -n gisfy-demo

Get the public endpoint with: kubectl get svc frontend-service -n gisfy-demo

Check backend logs with: kubectl logs deployment/backend -n gisfy-demo
Check database logs with: kubectl logs statefulset/postgres -n gisfy-demo

Do not apply the old k8s/ingress.yaml example; the frontend is exposed with a LoadBalancer Service for the initial EKS deployment.

## CI image publishing

Configure GitHub repository secrets DOCKER_USERNAME and DOCKER_PASSWORD (use a Docker Hub access token). GitHub Actions builds both images and tags them with the commit SHA. Deployment to EKS is a separate controlled step; the workflow does not yet create infrastructure or deploy to the cluster.

## Security and production notes

- The example password in local Compose is for development only.
- Do not commit k8s/secret.yaml, real passwords, AWS keys or Terraform state.
- The demo API has no authentication or authorization. Do not expose it to real users or sensitive operational data until access control and audit logging are implemented.
- A single PostgreSQL StatefulSet pod is a single point of failure. For production, use managed PostgreSQL or a properly operated HA PostgreSQL solution with backups, monitoring and restore drills.
- EKS, EC2 nodes, EBS, load balancers, NAT gateways and data transfer incur AWS charges. Review costs before creating infrastructure.
- Existing Terraform resources for the earlier EC2/RDS demo are not modified. Do not destroy or migrate them without reviewing a Terraform plan and database backup.
