# Sube las imágenes de la landing a un bucket de Amazon S3 (para servirlas desde S3 / CloudFront).
#
# Antes, una sola vez:
#   1. Instalar AWS CLI:   winget install Amazon.AWSCLI
#   2. Configurar tu cuenta (lo hacés VOS en tu terminal; nunca pegues tus claves en un chat):
#        aws configure
#
# Uso (desde esta carpeta):
#   powershell -NoProfile -ExecutionPolicy Bypass -File subir-imagenes-s3.ps1 -Bucket mi-bucket -Region us-east-1
#
# No borra nada del bucket: solo sube o actualiza archivos.
param(
  [Parameter(Mandatory = $true)][string]$Bucket,
  [Parameter(Mandatory = $true)][string]$Region,
  [string]$Carpeta = 'landing'
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$origen = Join-Path $here 'public\imagenes\landing'

if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
  Write-Output 'No encuentro AWS CLI. Instalalo con:  winget install Amazon.AWSCLI   y después corré:  aws configure'
  exit 1
}

$destino = "s3://$Bucket/$Carpeta"
# 1 día de caché + 7 días sirviendo la copia vieja mientras se actualiza (igual que en Netlify).
$cache = 'public, max-age=86400, stale-while-revalidate=604800'

Write-Output "Subiendo $origen  ->  $destino"
# .webp con su tipo correcto (algunas versiones de AWS CLI no lo detectan solas).
aws s3 sync $origen $destino --region $Region --cache-control $cache --exclude '*' --include '*.webp' --content-type 'image/webp'
if ($LASTEXITCODE -ne 0) { throw 'Falló la subida de las .webp' }
# Miniaturas .jpg
aws s3 sync $origen $destino --region $Region --cache-control $cache --exclude '*' --include '*.jpg' --content-type 'image/jpeg'
if ($LASTEXITCODE -ne 0) { throw 'Falló la subida de las .jpg' }

Write-Output ''
Write-Output 'Listo. Ahora creá el archivo .env.production en esta carpeta con UNA de estas líneas:'
Write-Output "  Con CloudFront (recomendado):  VITE_IMG_BASE=https://TU-DISTRIBUCION.cloudfront.net/$Carpeta/"
Write-Output "  Solo S3 (bucket público):      VITE_IMG_BASE=https://$Bucket.s3.$Region.amazonaws.com/$Carpeta/"
Write-Output 'y volvé a correr armar-zip.ps1. El zip saldrá sin la carpeta de imágenes (ya están en S3).'
