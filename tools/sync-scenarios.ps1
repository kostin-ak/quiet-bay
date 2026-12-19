$ErrorActionPreference = 'Stop'
$root = Join-Path (Split-Path $PSScriptRoot -Parent) 'scenarios'
$tags = foreach ($file in (Get-ChildItem -LiteralPath $root -File -Filter '*.js' | Sort-Object Name)) {
    $src=[Uri]::EscapeDataString($file.Name)
    '    <script src="scenarios/' + $src + '"></script>'
}
$index = Join-Path (Split-Path $PSScriptRoot -Parent) 'index.html'
$source = [IO.File]::ReadAllText($index)
$block = '(?s)<!-- scenarios:start -->.*?<!-- scenarios:end -->'
if ($source -notmatch $block) {throw 'No scenario placeholders in index.html'}
$result = $source -replace $block, ("<!-- scenarios:start -->`n" + ($tags -join "`n") + "`n    <!-- scenarios:end -->")
if ($source -cne $result) {[IO.File]::WriteAllText($index,$result,[Text.UTF8Encoding]::new($false))}
