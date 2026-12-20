variable "name" { type = string }
variable "vpc_id" { type = string }
variable "subnet_id" { type = string }
variable "ssh_allowed_cidr" {
  description = "Your public IP in CIDR notation, for example 198.51.100.20/32"
  type        = string
}
variable "key_name" {
  description = "Name of an existing EC2 key pair in the selected AWS region"
  type        = string
}
