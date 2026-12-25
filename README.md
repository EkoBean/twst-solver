# TWST Solver

用手上的卡，算出 DUO 與 buddy 最大的隊伍。四個分頁：手牌設定、現有隊伍最優解、新卡效益計算、DUO 樹狀圖（從一張中心卡沿 DUO 對象排出最多 5 張的路線）。

## 開發

```bash
npm install
npm run sync     # 下載卡片資料 + wiki 圖示（首次約 10 分鐘，之後只抓新卡）
npm run dev      # http://localhost:5190
npm test
npm run cli      # 不開網頁，直接用 samples/hand.json 跑求解器
```

## 資料來源

- 卡片資料：`SZ7M8ci7/simulator` 的 `chara.json`（該 repo 每 6 小時從 twst.wikiru.jp 更新）。
- 卡面圖示：直接從 twst.wikiru.jp 下載。每次請求間隔 1 秒；404（wiki 尚未上傳）不算錯誤，下次再試。
- `public/data/`、`public/icons/` 不進版控（上游沒有授權條款），由 `npm run sync` 產生。

## 部署（GitHub Pages，gh-pages 分支）

1. 在 GitHub 建立 repo，推送本專案。
2. Settings → Pages → Source 選 **Deploy from a branch**，分支選 `gh-pages`、資料夾 `/ (root)`。
3. `.github/workflows/deploy.yml` 會在 **每天 UTC 08:10 與 21:00（日本時間 17:10、06:00）**、推送到 main/master、手動觸發時，自動同步資料與圖示、建置並部署。這兩個時間是上游 `simulator` 實際更新時間（UTC 07:00–07:40、19:00–20:25）之後約 30 分鐘。
4. 手動更新並部署：`npm run deploy`（同步 → 建置 → 推到 gh-pages，不保留歷史）。

## 儲存

手牌、朋友卡池與設定存在瀏覽器 `localStorage`（不是 cookie：cookie 上限約 4KB，手牌檔放不下）。
計算結果與 DUO 樹狀圖的路線、假設清單只留在記憶體：切換分頁會保留，重新整理就清空。
匯入檔的等級、突破等原始數值原樣保存；匯出時原樣寫回。只有在本站勾選的新卡，才會寫入「最高等級、突破 0」。

## 計分規則

- 隊上角色集合 S = 所有卡的角色。buddy：每張卡 3 個槽，buddy 角色在 S 內就加該槽技能分。DUO：卡的 duo 角色在 S 內，而且兩張卡都還有名額，加 1。
- DUO 名額：一張卡最多和兩張隊友綁 DUO，自己指向的、指向自己的都算；相互 DUO 是同一張隊友，只算一次。名額不夠時，取成立數最多的排法。
- 持有只看有沒有，不看等級與突破；buddy 技能一律取完全突破後的效果。
- 可以分別排除 R、SR 卡：手牌與 support 都不使用該稀有度；新卡效益頁被評估的那張卡不受限制。手牌資料不會被改動。
- 4+1 的 support 預設從全卡池推薦；選「朋友卡池」時只從勾選或匯入的朋友卡片挑，魔法屬性與排除稀有度的條件同樣適用。
