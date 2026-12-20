output "ec2_instance_id" {
  value = module.ec2.instance_id
}
output "ec2_public_ip" {
  description = "Public IP of the EC2 application server"
  value       = module.ec2.public_ip
}
output "rds_endpoint" {
  description = "Use this hostname as DB_HOST in the application configuration"
  value       = module.rds.endpoint
}
output "rds_port" {
  value = module.rds.port
}
