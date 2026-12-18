admin_principal_arn = "arn:aws:iam::416283805230:role/AdminAccess"
admin_cidr          = "45.127.46.178/32" # Public IPv4 plus /32 for kubectl/Helm.


frontend_client_cidr = "0.0.0.0/0" # Browser egress IP with /32.

