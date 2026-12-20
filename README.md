# GISFY DevOps Assignment – Beginner-Friendly Demo

A small React frontend (built with Vite and served by Nginx), Node.js/Express API, and PostgreSQL application packaged with Docker and deployed to Kubernetes.

## Architecture
- Frontend: Nginx serving a simple HTML page and proxying /api to the backend.
- Backend: Node.js + Express + PostgreSQL client.
- Database: AWS RDS PostgreSQL for the cloud deployment. Docker Compose also provides a local PostgreSQL container for practice.
- Infrastructure: Terraform modules create an AWS VPC and RDS instance.
- Kubernetes: Minikube runs frontend and backend. A PVC is used for sample application uploads; the database storage is managed by RDS.
- CI: GitHub Actions builds and pushes the two images to Docker Hub.

## Prerequisites
Docker, Docker Compose, Node.js (optional for local development), Terraform, AWS CLI, kubectl, Minikube, and a Docker Hub account.

## 1. Run locally with Docker Compose
```bash
docker compose up --build -d
docker compose ps
```
Open http://localhost:8080 and http://localhost:5000/api.
Stop with `docker compose down`. Add `-v` only if you also want to delete the local database volume.

## 2. Create AWS infrastructure
Review `terraform/terraform.tfvars.example`. Copy it to `terraform/terraform.tfvars`, set a strong database password and your public IP in CIDR format (example: 203.0.113.10/32), then:
```bash
cd terraform
terraform init
terraform fmt -recursive
terraform validate
terraform plan
terraform apply
terraform output
```
This demo makes RDS publicly reachable but restricts PostgreSQL access to the configured client CIDR. Use only for a short-lived learning environment. For production, keep RDS private and connect through a VPN or private network. Terraform state may contain the DB password; do not commit state or tfvars.

## 3. Build and push images
Set the Docker Hub repository names in your terminal:
```bash
docker login
docker build -t YOUR_DOCKERHUB_USER/gisfy-backend:v1 ./backend
docker build -t YOUR_DOCKERHUB_USER/gisfy-frontend:v1 ./frontend
docker push YOUR_DOCKERHUB_USER/gisfy-backend:v1
docker push YOUR_DOCKERHUB_USER/gisfy-frontend:v1
```
For GitHub Actions, add repository secrets `DOCKER_USERNAME` and `DOCKER_PASSWORD` (use a Docker Hub access token).

## 4. Configure Kubernetes
Start Minikube:
```bash
minikube start
kubectl apply -f k8s/namespace.yaml
```
Copy `k8s/secret.example.yaml` to `k8s/secret.yaml`, enter the actual RDS password, and do not commit secret.yaml. Edit `k8s/configmap.yaml` with the RDS endpoint from Terraform output. Update image names in backend.yaml and frontend.yaml to your Docker Hub username.
```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/storage.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl get pods,svc,pvc -n gisfy-demo
```
Access the frontend:
```bash
minikube service frontend-service -n gisfy-demo
```

## 5. Ingress (optional)
Install an NGINX Ingress Controller, enable the Minikube ingress addon, then apply:
```bash
minikube addons enable ingress
kubectl apply -f k8s/ingress.yaml
``
Add the host in your local hosts file pointing to the Minikube IP, or use the Minikube tunnel/Ingress address as appropriate.

## 6. CI/CD
On every push to main, GitHub Actions builds and pushes frontend and backend images. Since Minikube runs on your own computer, the hosted GitHub runner cannot directly deploy to it. After a successful workflow, update the deployments manually:
```bash
kubectl set image deployment/backend backend=YOUR_DOCKERHUB_USER/gisfy-backend:NEW_TAG -n gisfy-demo
kubectl set image deployment/frontend frontend=YOUR_DOCKERHUB_USER/gisfy-frontend:NEW_TAG -n gisfy-demo
kubectl rollout status deployment/backend -n gisfy-demo
kubectl rollout status deployment/frontend -n gisfy-demo
``

## Notes
- RDS owns the database storage, so there is no database PV/PVC. The included PV/PVC is for demo upload files.
- The static frontend is intentionally minimal so the DevOps workflow is easy to understand.
- This is a learning/demo setup, not production hardened. Replace sample credentials, add tests/scanning, TLS, backups, and private networking before production use.
