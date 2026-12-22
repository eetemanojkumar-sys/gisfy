variable "aws_region" {
  description = "AWS region for the isolated EKS environment."
  type        = string
  default     = "ap-south-1"
}

variable "cluster_name" {
  description = "Name of the GISFY EKS cluster."
  type        = string
  default     = "gisfy-demo-eks"
}

variable "kubernetes_version" {
  description = "Kubernetes control plane version."
  type        = string
  default     = "1.37"
}

variable "vpc_cidr" {
  description = "Dedicated VPC CIDR. This does not reuse the existing EC2/RDS VPC."
  type        = string
  default     = "10.30.0.0/16"
}

variable "node_instance_types" {
  description = "EC2 instance types for the managed node group."
  type        = list(string)
  default     = ["m7i-flex.large"]
}

variable "node_desired_size" {
  description = "Desired number of EKS worker nodes."
  type        = number
  default     = 2
}

variable "node_min_size" {
  description = "Minimum number of EKS worker nodes."
  type        = number
  default     = 1
}

variable "node_max_size" {
  description = "Maximum number of EKS worker nodes."
  type        = number
  default     = 2
}
