# GISFY DevOps Assignment – Beginner-Friendly Demo

A React frontend, Node.js/Express API and PostgreSQL application. Terraform creates the AWS network, EC2 application server and RDS PostgreSQL database. Docker runs the application on EC2. Minikube is used separately to demonstrate the Kubernetes resources in this assignment.

## Architecture
- **VPC:** AWS network with public subnets.
- **EC2:** Ubuntu application server. Terraform installs Docker and Docker Compose.
- **RDS:** Managed PostgreSQL database. The EC2 security group is allowed to connect to port 5432.
- **Frontend:** React built with Vite and served by Nginx on port 8080.
- **Backend:** Node.js + Express API on port 5000, reachable from the frontend over the Docker network.
- **Kubernetes:** Minikube is the learning/demo cluster for Deployments, Services, Ingress, PV and PVC. The PV/PVC stores sample application uploads, not database files.
- **CI/CD:** GitHub Actions builds and pushes frontend and backend images to Docker Hub.

## Prerequisites
AWS account, AWS CLI credentials, Terraform, Docker, Docker Compose, kubectl, Minikube and a Docker Hub account.

## 1. Create AWS infrastructure
Copy the example variables file and update the values:
```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
```
Set both CIDR values to your own public IP followed by `/32`. Set a strong database password. Never commit `terraform.tfvars`.

Then run:
```bash
terraform init
terraform fmt -recursive
terraform validate
terraform plan
terraform apply
terraform output
```

Terraform creates:
1. VPC and two public subnets.
2. EC2 Ubuntu instance with Docker installed.
3. Security group allowing SSH only from your IP and frontend access on port 8080.
4. RDS PostgreSQL database. Its security group allows PostgreSQL from the EC2 security group and, optionally, your configured client IP.

Save the `ec2_public_ip` and `rds_endpoint` outputs. The EC2 instance type is `t3.small`; AWS charges may apply while it is running. This is a demo configuration, not a production architecture.

## 2. Build and push Docker images
From the repository root:
```bash
docker login
docker build -t YOUR_DOCKERHUB_USER/gisfy-backend:v1 ./backend
docker build -t YOUR_DOCKERHUB_USER/gisfy-frontend:v1 ./frontend
docker push YOUR_DOCKERHUB_USER/gisfy-backend:v1
docker push YOUR_DOCKERHUB_USER/gisfy-frontend:v1
```
Replace the placeholder with your Docker Hub username.

## 3. Run the application on EC2
SSH into the instance (replace the key file and IP):
```bash
ssh -i your-key.pem ubuntu@EC2_PUBLIC_IP
```
If you use an existing key pair, make sure that key is available to you and that the instance is configured to use it. The Terraform example currently does not create or select a key pair automatically; add your key pair name to the EC2 module before applying if you need SSH key access.

Create a Docker network:
```bash
sudo docker network create gisfy-net
```

Start the backend container and point it to the RDS endpoint:
```bash
sudo docker run -d --name gisfy-backend --network gisfy-net --network-alias backend-service --restart unless-stopped \
  -e DB_HOST=YOUR_RDS_ENDPOINT \
  -e DB_PORT=5432 \
  -e DB_NAME=gisfy \
  -e DB_USER=gisfyuser \
  -e DB_PASSWORD='YOUR_RDS_PASSWORD' \
  YOUR_DOCKERHUB_USER/gisfy-backend:v1
```

Start the frontend:
```bash
sudo docker run -d --name gisfy-frontend --network gisfy-net -p 8080:80 --restart unless-stopped \
  YOUR_DOCKERHUB_USER/gisfy-frontend:v1
```
Open `http://EC2_PUBLIC_IP:8080`. Check containers with `sudo docker ps` and backend readiness with `sudo docker logs gisfy-backend`.

For a safer setup, avoid typing the database password directly into shell history. Use a protected environment file or a secret manager. Do not expose port 5000 publicly.

## 4. Kubernetes demo with Minikube
The Kubernetes manifests are provided separately to demonstrate cluster objects. Start Minikube on your development machine:
```bash
minikube start
kubectl apply -f k8s/namespace.yaml
```
Copy `k8s/secret.example.yaml` to `k8s/secret.yaml`, enter the actual database password, and do not commit `secret.yaml`. Update `k8s/configmap.yaml` with the RDS endpoint and update image names in `k8s/backend.yaml` and `k8s/frontend.yaml`.

Apply the resources:
```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secret.yaml
kubectl apply -f k8s/storage.yaml
kubectl apply -f k8s/backend.yaml
kubectl apply -f k8s/frontend.yaml
kubectl get pods,svc,pvc -n gisfy-demo
```
The included PV/PVC is for application upload files. RDS manages its own database storage, so a database PV/PVC is not needed.

## 5. CI/CD
On every push to `main`, GitHub Actions builds and pushes the frontend and backend images. Add repository secrets named `DOCKER_USERNAME` and `DOCKER_PASSWORD` (use a Docker Hub access token). After a successful workflow, update the EC2 containers or Kubernetes deployment to use the new image tag.

## Important notes
- The Terraform EC2 module needs an EC2 key pair configured before you can SSH. The current module does not create a key pair.
- The RDS instance is publicly addressable for this simple demo, but its security group restricts access to the configured IP and EC2 security group. For production, use private subnets and private connectivity.
- Protect the RDS password and Terraform state. Terraform state may contain sensitive values.
- Minikube is a local Kubernetes demo cluster; it is not an AWS-managed EKS cluster.
- This project has not yet been validated end-to-end. Run `terraform validate`, inspect the plan, and test each stage before presenting it as working.
