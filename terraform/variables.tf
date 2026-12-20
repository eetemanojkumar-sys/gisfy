variable "aws_region" {
  description = "AWS region for the demo"
  type        = string
  default     = "ap-south-1"
}

variable "db_password" {
  description = "Password for the demo RDS database"
  type        = string
  sensitive   = true
}

variable "allowed_db_cidr" {
  description = "Optional direct database access from your public IP (/32)"
  type        = string
}

variable "ssh_allowed_cidr" {
  description = "Your public IP with /32, allowed to SSH to EC2"
  type        = string
}

variable "ec2_key_name" {
  description = "Existing EC2 key pair name in the selected AWS region"
  type        = string
}
