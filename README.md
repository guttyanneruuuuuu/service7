# Portal — Your Door to Anywhere

> **ブラウザだけで作れる3D空間シェアリング。URLを配るだけで誰でも入れる、「どこでもドア」のデジタル第0世代。**

高校2年の創業者が、将来"本物のどこでもドア"を作る会社を立ち上げるための **最初のプロダクト** 。

[▷ Live demo (GitHub Pages)](https://guttyanneruuuuuu.github.io/service7/)

---

## 🌊 なぜこれがブルーオーシャンなのか

| 既存サービス | 問題点 | Portalの解 |
|---|---|---|
| Horizon Worlds / VRChat | VRヘッドセット必須・重い・高い | **ブラウザだけで動く** |
| Roblox / Minecraft | アカウント必須・ゲーム特化 | **URLひとつ・SNS感覚** |
| Spatial.io / Gather | 法人向け・UI複雑・有料 | **完全無料・10秒で作れる** |
| Decentraland | Web3必須・ウォレット必要 | **完全サーバーレス・0円運用** |

**重要**: 空間データを **URLハッシュに直接エンコード** するので、バックエンド・DB・サーバー全て不要。= **0円で無限スケール** できる。

---

## 🏗 アーキテクチャ

```
[Editor] --(JSON space data)--> [Base64] --(URL hash)--> [Portal]
                                                              │
                                                              ↓
                                                        [Three.js 3D Scene]
```

- `index.html` - ランディングページ (3D浮遊ドア背景 + ギャラリー)
- `editor.html` - ドラッグ&ドロップで空間を作るエディター
- `portal.html` - 作られた空間に「入る」FPS視点ビューア
- `js/space.js` - 空間データのエンコード/デコード + プリセット
- `js/portal.js` - FPSウォーカー + ポータル遷移
- `js/editor.js` - 空間エディター + インスペクター
- `js/landing.js` - ランディングページの3D演出

**依存はThree.jsのみ**(CDNから自動ロード)。ビルド不要の純ES Modules。

---

## 🚀 使い方

### ローカル起動
```bash
python3 -m http.server 8000
# → http://localhost:8000
```

### GitHub Pagesにデプロイ
```bash
git push origin main
# → Settings > Pages > Branch: main → root
```

---

## 💰 マネタイズ戦略 (Roadmap)

### Phase 0: 無料で10万ユーザー獲得 (0〜6ヶ月)
- 完全無料・SNSバズ狙い (TikTokで「自分の部屋を3Dで共有」チャレンジ)
- **ネットワーク効果**: 誰かがシェア → そのURLから他人も訪問 → 訪問者もエディターへ誘導
- ドメイン代のみ (〜$10/年)

### Phase 1: Premium (10万ユーザー〜)
- **Portal Pro** ($5/月): 有料テーマ、3Dモデルインポート、カスタムドメイン
- **名前空間**: `portal.app/yourname` のような短縮URL (短縮サーバー導入)

### Phase 2: B2B展開 (50万ユーザー〜)
- **企業用バーチャルショールーム** ($500〜/月)
  - アパレル・不動産・自動車 → 製品を3D空間で展示
- **イベント会場** ($200〜/イベント)
  - 結婚式・展示会のバーチャル会場

### Phase 3: 資産売却 / 拡大 (100万ユーザー〜)
- M&A候補: Meta / Apple / Niantic / Roblox
- **Palmer Luckey モデル**: Oculusは2年で $2B で Facebook に売却された

---

## 📈 グロース戦略 (直接営業/DMが苦手な君向け)

### 1. プロダクト駆動グロース (PLG)
- エディターで作った空間は **自動でURLを生成** → シェアしたくなる
- シェア先の人は **そのURL経由でエディターへ誘導** → 雪だるま式に拡散

### 2. コンテンツ経由
- TikTok/YouTube Shorts: 「3D空間を30秒で作る動画」
- Redditの `r/internetisbeautiful`, `r/InteractiveWebsites` に投稿 (過去のヒット事例多数)
- Hacker News で Show HN 投稿
- Product Hunt ローンチ

### 3. コミュニティ
- Twitter/X で #PortalChallenge タグ発進
- Discordサーバー: 作った空間をシェアするギャラリー

---

## 🧬 Vision (なぜドラえもんとどこでもドアに繋がるのか)

```
2026: Portal (Web 3D shared spaces) → 10万ユーザー → 資金調達
  ↓
2028: Portal XR (Vision Pro / Quest 対応) → 本物の空間没入
  ↓
2030: Portal Physical (テレプレゼンスロボット) → 遠隔操作の身体
  ↓
2035+: 量子通信+ニューラル同期 → 真のどこでもドア
```

Palmer Luckey (Oculus創業・19歳) も最初はプロトタイプのVRヘッドセットを Kickstarter に置いただけ。ハードはソフトの後から来る。**まずデジタルで空間移動を文化にする**。これがPortalの役割。

---

## 📜 License

MIT — 好きに使ってください。

## 👤 Founder

高校2年生、17歳。
将来の目標: イーロン・マスクを超える、「どこでもドア」と「ドラえもん」を現実にする会社を創る。

---

> "場所の概念は、もうすぐ終わる。" — Founder's Manifesto
