param(
  [string]$img = "F:\我的南京\素材\wc\neihao\0828\微信图片_20260827173946_14270_3.jpg",
  [int]$cols = 46
)

Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap $img
$rawW = $bmp.Width
$rawH = $bmp.Height
$h = [int][math]::Round($cols * ($rawH / $rawW))
if ($h -gt 64) { $h = 64 }

$small = New-Object System.Drawing.Bitmap $cols, $h
$gr = [System.Drawing.Graphics]::FromImage($small)
$gr.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gr.DrawImage($bmp, 0, 0, $cols, $h)
$gr.Dispose()
$bmp.Dispose()

# 背景色：四角平均
$ct = @($small.GetPixel(0, 0), $small.GetPixel($cols - 1, 0), $small.GetPixel(0, $h - 1), $small.GetPixel($cols - 1, $h - 1))
$bgR = 0; $bgG = 0; $bgB = 0
foreach ($c in $ct) { $bgR += [int]$c.R; $bgG += [int]$c.G; $bgB += [int]$c.B }
$bgR = [int]($bgR / 4); $bgG = [int]($bgG / 4); $bgB = [int]($bgB / 4)

$lastX = $cols - 1
$lastY = $h - 1
function IsBg($px, $x, $y) {
  $c = $px.GetPixel($x, $y)
  $dr = [int]$c.R - $bgR; $dg = [int]$c.G - $bgG; $db = [int]$c.B - $bgB
  return (([math]::Sqrt($dr * $dr + $dg * $dg + $db * $db)) -lt 42)
}

# isBg 数组
$isBg = New-Object 'bool[,]' $cols, $h
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $cols; $x++) { $isBg[$x, $y] = (IsBg $small $x $y) }
}

# 从四周洪水填充背景
$removed = New-Object 'bool[,]' $cols, $h
$queue = New-Object System.Collections.Queue
for ($x = 0; $x -lt $cols; $x++) {
  if ($isBg[$x, 0] -and -not $removed[$x, 0]) { $removed[$x, 0] = $true; $queue.Enqueue(@($x, 0)) }
  if ($isBg[$x, $lastY] -and -not $removed[$x, $lastY]) { $removed[$x, $lastY] = $true; $queue.Enqueue(@($x, $lastY)) }
}
for ($y = 0; $y -lt $h; $y++) {
  if ($isBg[0, $y] -and -not $removed[0, $y]) { $removed[0, $y] = $true; $queue.Enqueue(@(0, $y)) }
  if ($isBg[$lastX, $y] -and -not $removed[$lastX, $y]) { $removed[$lastX, $y] = $true; $queue.Enqueue(@($lastX, $y)) }
}
$dirs = @(@(1, 0), @(-1, 0), @(0, 1), @(0, -1))
while ($queue.Count -gt 0) {
  $p = $queue.Dequeue()
  $cx = [int]$p[0]; $cy = [int]$p[1]
  foreach ($d in $dirs) {
    $nx = $cx + $d[0]; $ny = $cy + $d[1]
    if ($nx -ge 0 -and $nx -lt $cols -and $ny -ge 0 -and $ny -lt $h -and $isBg[$nx, $ny] -and -not $removed[$nx, $ny]) {
      $removed[$nx, $ny] = $true; $queue.Enqueue(@($nx, $ny))
    }
  }
}

# 前景包围盒
$minX = $cols; $minY = $h; $maxX = 0; $maxY = 0
$fgCount = 0
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $cols; $x++) {
    if (-not $removed[$x, $y]) {
      $fgCount++
      if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }
      if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
    }
  }
}
if ($fgCount -lt 4) { Write-Output "no foreground found!"; exit 1 }
$bw = $maxX - $minX + 1
$bh = $maxY - $minY + 1

# 调色板：前景 4bit 直方图 top 9
$hist = @{}
for ($y = $minY; $y -le $maxY; $y++) {
  for ($x = $minX; $x -le $maxX; $x++) {
    if ($removed[$x, $y]) { continue }
    $c = $small.GetPixel($x, $y)
    $qr = [int][math]::Floor([int]$c.R / 16); $qg = [int][math]::Floor([int]$c.G / 16); $qb = [int][math]::Floor([int]$c.B / 16)
    $k = "$qr,$qg,$qb"
    if ($hist.ContainsKey($k)) { $hist[$k]++ } else { $hist[$k] = 1 }
  }
}
$pal = New-Object System.Collections.ArrayList
$top = $hist.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 9
foreach ($kv in $top) {
  $parts = $kv.Key -split ","
  [void]$pal.Add([pscustomobject]@{ r = [math]::Min(255, [int]$parts[0] * 16 + 8); g = [math]::Min(255, [int]$parts[1] * 16 + 8); b = [math]::Min(255, [int]$parts[2] * 16 + 8) })
}
if ($pal.Count -lt 4) {
  [void]$pal.Add([pscustomobject]@{ r = 40; g = 24; b = 12 })
  [void]$pal.Add([pscustomobject]@{ r = 245; g = 235; b = 214 })
  [void]$pal.Add([pscustomobject]@{ r = 200; g = 150; b = 70 })
}
function Nearest($r, $g, $b) {
  $best = 0; $bd = 1e9
  for ($i = 0; $i -lt $pal.Count; $i++) {
    $p = $pal[$i]
    $dr = $r - $p.r; $dg = $g - $p.g; $db = $b - $p.b
    $d = ($dr * $dr + $dg * $dg + $db * $db)
    if ($d -lt $bd) { $bd = $d; $best = $i }
  }
  return $best
}

# 渲染（放大 8x，透明底，只画前景）
$scale = 8
$out = New-Object System.Drawing.Bitmap ($bw * $scale), ($bh * $scale)
$og = [System.Drawing.Graphics]::FromImage($out)
$og.Clear([System.Drawing.Color]::Transparent)
$og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$og.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
for ($y = $minY; $y -le $maxY; $y++) {
  for ($x = $minX; $x -le $maxX; $x++) {
    if ($removed[$x, $y]) { continue }
    $c = $small.GetPixel($x, $y)
    $idx = Nearest ([int]$c.R) ([int]$c.G) ([int]$c.B)
    $col = [System.Drawing.Color]::FromArgb($pal[$idx].r, $pal[$idx].g, $pal[$idx].b)
    $br = New-Object System.Drawing.SolidBrush $col
    $og.FillRectangle($br, (($x - $minX) * $scale), (($y - $minY) * $scale), $scale, $scale)
    $br.Dispose()
  }
}
$og.Dispose()
$outPath = Join-Path (Split-Path $PSScriptRoot -Parent) "dog-sprite.png"
$out.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$out.Dispose()
$small.Dispose()

Write-Output "bg=rgb($bgR,$bgG,$bgB) palette=$($pal.Count) fg=$fgCount bbox=${bw}x${bh}"
Write-Output "saved: $outPath"

# ASCII 轮廓校验（前景 = 字母，背景 = 空格）
for ($y = $minY; $y -le $maxY; $y++) {
  $line = ""
  for ($x = $minX; $x -le $maxX; $x++) {
    if ($removed[$x, $y]) { $line += " " } else { $line += "#" }
  }
  Write-Output $line
}
