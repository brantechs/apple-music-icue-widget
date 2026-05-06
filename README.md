# Apple Music iCUE Widget

Apple Music for Windows の Now Playing 情報を取得し、Corsair XENEON EDGE / iCUE Widget 向けに表示するローカルウィジェット実験プロジェクトです。

## Features

* Apple Music for Windows の再生中情報表示
* 曲名 / アーティスト / ジャケット / シークバー表示
* 再生 / 一時停止 / 前へ / 次へ
* Windows マスター音量の取得 / 変更
* ジャケット画像から背景色を自動生成
* アーティスト名タップによる関連楽曲一覧表示
* iCUE Widget 化に向けたフロントエンド分離

## Architecture

```text
iCUE Widget / Browser Frontend
  -> http://127.0.0.1:8765/api/*
  -> ASP.NET Core local backend
  -> Windows GSMTC
  -> Apple Music for Windows
```

## Requirements

* Windows 11
* .NET 8 SDK
* Apple Music for Windows
* Corsair iCUE 5.44 or later
* XENEON EDGE for widget testing

## Project Structure

```text
apple-music-icue-widget/
├─ Program.cs
├─ Models/
├─ Services/
├─ wwwroot/
│  ├─ index.html
│  ├─ css/
│  │  └─ app.css
│  ├─ js/
│  │  └─ app.js
│  └─ icons/
└─ widget/
   ├─ index.html
   ├─ manifest.json
   ├─ styles/
   ├─ scripts/
   └─ resources/
```

## Run

```powershell
dotnet run --urls http://127.0.0.1:8765
```

Then open:

```text
http://127.0.0.1:8765
```

## API Overview

```text
GET  /api/nowplaying      Current Apple Music playback information
GET  /api/artwork         Current artwork image
GET  /api/artwork-debug   Artwork debug information
GET  /api/sessions        GSMTC media sessions
POST /api/playpause       Toggle play / pause
POST /api/previous        Skip to previous track
POST /api/next            Skip to next track
GET  /api/volume          Get Windows master volume
POST /api/volume          Set Windows master volume
GET  /api/artist-songs    Search songs by artist name
POST /api/open-url        Open Apple Music URL
```

## iCUE Widget Build Flow

The `wwwroot` frontend can be copied into the `widget` directory and packaged as an iCUE widget.

```text
widget/
├─ index.html
├─ manifest.json
├─ styles/app.css
├─ scripts/app.js
└─ resources/*.svg
```

The widget frontend calls the local backend:

```text
http://127.0.0.1:8765/api/*
```

Therefore, the ASP.NET Core backend must be running before the widget can display Apple Music information.

## Known Limitations

Some Apple Music for Windows controls are not exposed through Windows GSMTC.

Known limitations:

* Shuffle control may not be available
* Repeat control may not be available
* Playback seek may not be available
* Apple Music queue cannot currently be retrieved through GSMTC
* Opening a track URL may bring Apple Music to the foreground without directly changing the currently playing track

## Development Notes

The project currently uses:

* ASP.NET Core Minimal API
* Windows GSMTC for media session access
* NAudio for Windows master volume control
* Static frontend under `wwwroot`
* SVG mask icons for player controls

## Branch Naming

Current baseline branch suggestion:

```text
chore/first-light-baseline
```

`first light` means the first successful observation by an instrument, and represents the first working baseline where Apple Music playback information is displayed on XENEON EDGE.

Future widget packaging branch suggestion:

```text
feature/forge-the-widget
```

## License

MIT License
