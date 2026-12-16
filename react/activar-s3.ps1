# Deja las imágenes de la landing en Amazon S3 + CloudFront y conecta la página, todo de una:
#   1. Crea un bucket S3 privado (nadie entra directo; solo CloudFront).
#   2. Crea una distribución CloudFront (CDN: sirve las fotos desde servidores cerca de cada visitante).
#   3. Le da permiso a CloudFront para leer el bucket.
#   4. Sube las imágenes con caché de 1 día.
#   5. Espera a que CloudFront esté activo y comprueba que una foto responde.
#   6. Escribe .env.production y vuelve a armar el zip para Netlify (sin fotos adentro).
#
# Antes, una sola vez (lo hacés VOS; tus claves nunca se comparten):
#   aws configure
#
# Uso (desde esta carpeta):
#   powershell -NoProfile -ExecutionPolicy Bypass -File activar-s3.ps1 -Bucket muki-tattos-imagenes -Region us-east-1
#
# Se puede correr de nuevo sin duplicar nada: lo ya creado queda anotado en aws-recursos.json.
param(
  [Parameter(Mandatory = $true)][string]$Bucket,
  [string]$Region = 'us-east-1',
  [string]$Carpeta = 'landing'
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$origen = Join-Path $here 'public\imagenes\landing'
$estado = Join-Path $here 'aws-recursos.json'
$tmp = Join-Path $env:TEMP ('activar-s3-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $tmp | Out-Null
$utf8 = New-Object Text.UTF8Encoding $false

function Write-Paso([string]$t) { Write-Output ''; Write-Output ('== ' + $t) }
function Save-Json([string]$nombre, $obj) {
  $p = Join-Path $tmp $nombre
  [IO.File]::WriteAllText($p, ($obj | ConvertTo-Json -Depth 20), $utf8)
  return ('file://' + $p)
}
# PowerShell 5.1 convierte los avisos de aws (stderr) en errores: acá se juntan como texto y manda el código de salida
function Invoke-Aws {
  $ErrorActionPreference = 'Continue'
  $out = & aws @args 2>&1 | ForEach-Object { "$_" }
  if ($LASTEXITCODE -ne 0) { throw ('aws ' + ($args -join ' ') + "`n" + ($out | Out-String)) }
  return (($out | Where-Object { $_ -notmatch '^\s*$' }) -join "`n")
}
function Test-Aws {
  $ErrorActionPreference = 'Continue'
  & aws @args 2>&1 | Out-Null
  return ($LASTEXITCODE -eq 0)
}
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# --- Requisitos ---
foreach ($p in @('C:\Program Files\Amazon\AWSCLIV2', "$env:LOCALAPPDATA\Programs\Amazon\AWSCLIV2")) {
  if ((Test-Path $p) -and ($env:Path -notlike "*$p*")) { $env:Path = $p + ';' + $env:Path }
}
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) { throw 'No encuentro AWS CLI. Instalalo con:  winget install Amazon.AWSCLI' }
if ($Bucket -cnotmatch '^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$') { throw 'El nombre del bucket va en minúsculas, sin espacios (letras, números y guiones), de 3 a 63 caracteres.' }
if (-not (Test-Path -LiteralPath $origen)) { throw "No encuentro las imágenes en $origen" }

Write-Paso 'Comprobando tu cuenta de AWS'
try { $cuenta = (Invoke-Aws sts get-caller-identity --query Account --output text).Trim() }
catch { throw 'AWS CLI no tiene una cuenta configurada. Corré  aws configure  en tu terminal (con tus claves) y volvé a intentar.' }
Write-Output "Cuenta: $cuenta"

$r = @{}
if (Test-Path -LiteralPath $estado) {
  $j = Get-Content -LiteralPath $estado -Raw | ConvertFrom-Json
  foreach ($pr in $j.PSObject.Properties) { $r[$pr.Name] = $pr.Value }
}
if ($r.bucket -and $r.bucket -ne $Bucket) { throw "Este proyecto ya usa el bucket $($r.bucket). Si querés otro, borrá aws-recursos.json primero." }
$r.bucket = $Bucket; $r.region = $Region
$guardar = { [IO.File]::WriteAllText($estado, ($r | ConvertTo-Json), $utf8) }

# --- 1. Bucket ---
Write-Paso "Bucket s3://$Bucket"
if (Test-Aws s3api head-bucket --bucket $Bucket) {
  Write-Output 'Ya existe y es tuyo: lo uso.'
} else {
  if ($Region -eq 'us-east-1') { Invoke-Aws s3api create-bucket --bucket $Bucket --region $Region | Out-Null }
  else { Invoke-Aws s3api create-bucket --bucket $Bucket --region $Region --create-bucket-configuration "LocationConstraint=$Region" | Out-Null }
  Write-Output 'Creado.'
}
# Privado: sin acceso público directo
Invoke-Aws s3api put-public-access-block --bucket $Bucket --public-access-block-configuration 'BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true' | Out-Null
& $guardar

# --- 2. Acceso de CloudFront (OAC) ---
Write-Paso 'Permiso de CloudFront'
if (-not $r.oacId) {
  $oac = Save-Json 'oac.json' @{
    Name = ("$Bucket-oac").Substring(0, [Math]::Min(64, ("$Bucket-oac").Length))
    Description = 'Acceso de CloudFront a las imagenes de la landing'
    SigningProtocol = 'sigv4'; SigningBehavior = 'always'; OriginAccessControlOriginType = 's3'
  }
  $r.oacId = (Invoke-Aws cloudfront create-origin-access-control --origin-access-control-config $oac --query 'OriginAccessControl.Id' --output text).Trim()
  & $guardar
}
Write-Output "OAC: $($r.oacId)"

# --- 3. Distribución CloudFront ---
Write-Paso 'Distribución CloudFront'
if (-not $r.distId) {
  $get = @{ Quantity = 2; Items = @('GET', 'HEAD') }
  $dist = Save-Json 'dist.json' @{
    CallerReference = 'landing-' + [DateTime]::UtcNow.ToString('yyyyMMddHHmmss')
    Comment = "Imagenes de la landing ($Bucket)"
    Enabled = $true
    HttpVersion = 'http2and3'
    PriceClass = 'PriceClass_All'
    Origins = @{ Quantity = 1; Items = @(@{
      Id = 's3-imagenes'
      DomainName = "$Bucket.s3.$Region.amazonaws.com"
      OriginAccessControlId = $r.oacId
      S3OriginConfig = @{ OriginAccessIdentity = '' }
    }) }
    DefaultCacheBehavior = @{
      TargetOriginId = 's3-imagenes'
      ViewerProtocolPolicy = 'redirect-to-https'
      CachePolicyId = '658327ea-f89d-4fab-a63d-7e88639e58f6'  # "CachingOptimized" (administrada por AWS)
      Compress = $true
      AllowedMethods = @{ Quantity = 2; Items = @('GET', 'HEAD'); CachedMethods = $get }
    }
  }
  $res = Invoke-Aws cloudfront create-distribution --distribution-config $dist --query '[Distribution.Id,Distribution.DomainName]' --output text
  $partes = $res.Trim() -split '\s+'
  $r.distId = $partes[0]; $r.dominio = $partes[1]
  & $guardar
}
Write-Output "Distribución: $($r.distId)  ->  https://$($r.dominio)"

# --- 4. Política del bucket: solo esta distribución puede leer ---
$pol = Save-Json 'policy.json' @{
  Version = '2012-10-17'
  Statement = @(@{
    Sid = 'SoloCloudFront'; Effect = 'Allow'
    Principal = @{ Service = 'cloudfront.amazonaws.com' }
    Action = 's3:GetObject'
    Resource = "arn:aws:s3:::$Bucket/*"
    Condition = @{ StringEquals = @{ 'AWS:SourceArn' = "arn:aws:cloudfront::${cuenta}:distribution/$($r.distId)" } }
  })
}
Invoke-Aws s3api put-bucket-policy --bucket $Bucket --policy $pol | Out-Null

# --- 5. Subir imágenes ---
Write-Paso 'Subiendo imágenes'
$cache = 'public, max-age=86400, stale-while-revalidate=604800'
Invoke-Aws s3 sync $origen "s3://$Bucket/$Carpeta" --region $Region --cache-control $cache --exclude '*' --include '*.webp' --content-type 'image/webp' --only-show-errors | Out-Null
Invoke-Aws s3 sync $origen "s3://$Bucket/$Carpeta" --region $Region --cache-control $cache --exclude '*' --include '*.jpg' --content-type 'image/jpeg' --only-show-errors | Out-Null
$n = (Get-ChildItem -LiteralPath $origen -Recurse -File -Include *.webp, *.jpg).Count
Write-Output "$n imágenes en s3://$Bucket/$Carpeta"

# --- 6. Esperar a CloudFront y comprobar ---
Write-Paso 'Esperando a que CloudFront quede activo (suele tardar 5 a 15 minutos)'
Invoke-Aws cloudfront wait distribution-deployed --id $r.distId | Out-Null
$base = "https://$($r.dominio)/$Carpeta/"
$prueba = $base + 's1-fondo.webp'
$ok = $false
for ($i = 0; $i -lt 10 -and -not $ok; $i++) {
  try { $resp = Invoke-WebRequest -Uri $prueba -Method Head -UseBasicParsing -TimeoutSec 20; $ok = ($resp.StatusCode -eq 200) } catch { Start-Sleep -Seconds 15 }
}
if (-not $ok) { throw "CloudFront todavía no entrega $prueba. Esperá unos minutos y volvé a correr este script (no duplica nada)." }
Write-Output "OK: $prueba responde."

# --- 7. Conectar la página y rearmar el zip ---
Write-Paso 'Conectando la página'
[IO.File]::WriteAllText((Join-Path $here '.env.production'), "# Imágenes servidas desde CloudFront (creado por activar-s3.ps1)`nVITE_IMG_BASE=$base`n", $utf8)
$r.base = $base; & $guardar
& (Join-Path $here 'armar-zip.ps1')
Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue

Write-Output ''
Write-Output "Listo. Las imágenes salen de $base"
Write-Output 'Subí el zip nuevo a Netlify. Para volver a Netlify: borrá .env.production y corré armar-zip.ps1.'
