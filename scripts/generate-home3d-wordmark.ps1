# generate-home3d-wordmark.ps1 — 生成首页 3D 词标「内耗实验室」PNG（可复现）
# 依赖 Windows 自带 System.Drawing + 系统字体 STHUPO（华文琥珀，圆润粗体，最接近设计稿）。
# 结构：柔影 → 金色贴纸外描边 → 深棕立体挤出 → 深棕粗描边 → 米白渐变字面。
# 用法：powershell -ExecutionPolicy Bypass -File scripts/generate-home3d-wordmark.ps1 [-Out <path>]
param(
    [string]$Out = (Join-Path $PSScriptRoot "..\src\static\home-3d\wordmark.png"),
    [string]$FontName = "STHUPO",
    [string]$Text = "内耗实验室"
)
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"

$W = 1000
$H = 340
$bmp = New-Object System.Drawing.Bitmap($W, $H, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

$fontFamily = New-Object System.Drawing.FontFamily($FontName)
$emSize = 176
$fmt = New-Object System.Drawing.StringFormat
$fmt.Alignment = [System.Drawing.StringAlignment]::Near
$fmt.LineAlignment = [System.Drawing.StringAlignment]::Near
$fmt.FormatFlags = [System.Drawing.StringFormatFlags]::MeasureTrailingSpaces

$rawPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$rawPath.AddString($Text, $fontFamily, 0, $emSize, [System.Drawing.PointF]::new(0, 0), $fmt)
$b = $rawPath.GetBounds()
$offX = [single](($W - $b.Width) / 2 - $b.X)
$offY = [single](($H - $b.Height) / 2 - $b.Y)

function New-TextPath([single]$dx, [single]$dy) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddString($Text, $fontFamily, 0, $emSize, [System.Drawing.PointF]::new([single]($offX + $dx), [single]($offY + $dy)), $fmt)
    return $p
}

function New-Pen([string]$hex, [single]$width, [int]$alpha = 255) {
    $c = [System.Drawing.ColorTranslator]::FromHtml($hex)
    $c = [System.Drawing.Color]::FromArgb($alpha, $c.R, $c.G, $c.B)
    $pen = New-Object System.Drawing.Pen($c, $width)
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    return $pen
}

function Fill-Path([System.Drawing.Drawing2D.GraphicsPath]$path, [System.Drawing.Brush]$brush) {
    $g.FillPath($brush, $path)
}

# 1) 柔和投影（金色外描边形状的模糊影，向右下偏移）
$shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 92, 56, 24))
for ($i = 0; $i -lt 7; $i++) {
    $sw = 60 + $i * 10
    $p = New-TextPath (12) (30 + $i)
    $pen = New-Pen "#5C3818" $sw 20
    $g.DrawPath($pen, $p)
    $fill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(20, 92, 56, 24))
    $g.FillPath($fill, $p)
    $fill.Dispose(); $pen.Dispose(); $p.Dispose()
}

# 2) 金色贴纸外描边（最外圈 ~14px）
$goldPath = New-TextPath 0 0
$goldPen = New-Pen "#F5C552" 66
$goldFill = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    [System.Drawing.RectangleF]::new(0, 0, [single]$W, [single]$H),
    [System.Drawing.ColorTranslator]::FromHtml("#FFE59A"),
    [System.Drawing.ColorTranslator]::FromHtml("#F3B942"),
    90)
$g.DrawPath($goldPen, $goldPath)
$g.FillPath($goldFill, $goldPath)
$goldPen.Dispose(); $goldFill.Dispose(); $goldPath.Dispose()

# 3) 深棕立体挤出（向左下逐层错开）
for ($d = 18; $d -ge 1; $d--) {
    $p = New-TextPath (-$d * 0.38) ($d * 0.95)
    $pen = New-Pen "#2E201C" 40
    $fill = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#2E201C"))
    $g.DrawPath($pen, $p)
    $g.FillPath($fill, $p)
    $fill.Dispose(); $pen.Dispose(); $p.Dispose()
}

# 4) 深棕粗描边（36px → 外扩 18px，金色外圈露出 ~15px）
$darkPath = New-TextPath 0 0
$darkPen = New-Pen "#3B2A25" 38
$darkFill = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#3B2A25"))
$g.DrawPath($darkPen, $darkPath)
$g.FillPath($darkFill, $darkPath)
$darkPen.Dispose(); $darkFill.Dispose(); $darkPath.Dispose()

# 5) 米白渐变字面（上亮下暖）
$facePath = New-TextPath 0 0
$faceBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    [System.Drawing.RectangleF]::new(0, 0, [single]$W, [single]$H),
    [System.Drawing.ColorTranslator]::FromHtml("#FFFDF4"),
    [System.Drawing.ColorTranslator]::FromHtml("#EFDDBC"),
    90)
$g.FillPath($faceBrush, $facePath)
$faceBrush.Dispose(); $facePath.Dispose()

# 6) 字面顶部柔和高光条（裁剪在字面内）
$facePath2 = New-TextPath 0 0
$g.SetClip($facePath2)
$hlRect = [System.Drawing.RectangleF]::new(0, [single]($b.Y - 40), [single]$W, [single]($b.Height * 0.55))
$hlBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush -ArgumentList $hlRect, ([System.Drawing.Color]::FromArgb(110, 255, 255, 255)), ([System.Drawing.Color]::FromArgb(0, 255, 255, 255)), ([single]90)
$g.FillRectangle($hlBrush, [System.Drawing.RectangleF]::new(0, [single]($b.Y - 40), [single]$W, [single]$b.Height))
$hlBrush.Dispose()
$g.ResetClip()
$facePath2.Dispose()

$outDir = Split-Path -Parent $Out
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Force $outDir | Out-Null }
$bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
Write-Output ("wordmark written: {0} ({1:N0} bytes)" -f $Out, (Get-Item $Out).Length)
