# Compila la página y arma el zip para Netlify con lo que hay en dist/ (rutas con "/", como necesita Netlify).
# Uso (desde esta carpeta):  powershell -NoProfile -ExecutionPolicy Bypass -File armar-zip.ps1
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:Path = "C:\Program Files\nodejs;" + $env:Path
Push-Location $here
try {
  npm run build
  if ($LASTEXITCODE -ne 0) { throw 'La compilación falló' }
} finally { Pop-Location }

$dist = Join-Path $here 'dist'
$zip = Join-Path (Split-Path $here -Parent) 'muki-tattos-sitio.zip'
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force -Confirm:$false }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$z = [IO.Compression.ZipFile]::Open($zip, 'Create')
foreach ($f in Get-ChildItem -LiteralPath $dist -Recurse -File) {
  $name = $f.FullName.Substring($dist.Length + 1) -replace '\\', '/'
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($z, $f.FullName, $name, 'Optimal')
}
$z.Dispose()
$z = [IO.Compression.ZipFile]::OpenRead($zip)
$n = $z.Entries.Count
$z.Dispose()
Write-Output ('{0}  ->  {1} archivos, {2:N1} MB' -f $zip, $n, ((Get-Item $zip).Length / 1MB))
