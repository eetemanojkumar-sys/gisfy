output "rds_endpoint" {
  description = "Use this hostname as DB_HOST in k8s/configmap.yaml"
  value       = module.rds.endpoint
}
output "rds_port" {
  value = module.rds.port
}
