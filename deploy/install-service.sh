#!/usr/bin/env bash
# Instala o actualiza el backend como servicio de systemd.
#
# Uso, sin sudo y con el usuario que ejecutará el servicio:
#   bash deploy/install-service.sh
#
# La clave de acceso se lee de ~/.sim_env. SIM_ENV_FILE permite usar otro archivo.
# Hay que ejecutarlo de nuevo si cambia la versión de Node o la ubicación del proyecto.
#
# Autores: Fabiola Sáez-Delgado <fsaez@ucsc.cl>, Pilar Jara-Coatt,
# Javier Mella-Norambuena y Paulo Coronado-Sánchez.
# Copyright 2026-2027 Thrive-XR Simulator. Ver NOTICE. Licencia Apache-2.0.

set -euo pipefail

service_name="thrive-backend"
backend_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/../backend" && pwd)"
env_file="${SIM_ENV_FILE:-$HOME/.sim_env}"
node_bin="$(command -v node)"
user_name="$(id -un)"

# Falla con el mensaje del sistema si no se puede leer la clave
head -c 0 "$env_file"

sudo tee "/etc/systemd/system/$service_name.service" > /dev/null <<UNIT
[Unit]
Description=Backend Thrive-XR Simulator
After=network-online.target
Wants=network-online.target

[Service]
User=$user_name
WorkingDirectory=$backend_dir
ExecStart=/bin/bash -c '. "$env_file" && exec "$node_bin" --disable-warning=ExperimentalWarning main.ts'
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT

sudo systemctl daemon-reload
sudo systemctl enable "$service_name"
sudo systemctl restart "$service_name"

# Espera a que arranque antes de mostrar el estado
sleep 2
systemctl status "$service_name" --no-pager
