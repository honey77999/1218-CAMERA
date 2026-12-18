# 手勢偵測圖片播放器

透過瀏覽器攝影機辨識單手手勢，控制圖片展示；也可以使用按鈕。攝影機畫面與辨識在瀏覽器內處理，不會由本專案上傳到伺服器。

## 規劃流程

1. 建立左右分欄的攝影機及圖片展示介面，並支援小螢幕排列。
2. 透過瀏覽器取得攝影機授權，以 MediaPipe Hand Landmarker 擷取手部關鍵點。
3. 將手勢轉成圖片控制：張開手掌向畫面左／右移動、只伸食指、只伸小指；加入防重複觸發與按鈕控制。
4. 提供範例圖片與本機多圖選擇；選擇的圖片只保留在目前瀏覽器分頁，重新整理後恢復範例。
5. 使用 Python 標準函式庫提供網頁，設定 Render Web Service，測試相機權限、手勢與部署。

## 套件安裝清單

- Python 3.12 以上：只使用標準函式庫，`requirements.txt` 無需額外 pip 套件。
- 瀏覽器端：`@mediapipe/tasks-vision` 0.10.21，以 CDN 載入，無須 npm 安裝；模型亦從 Google 下載。首次及後續載入需要網路，且須能存取 jsDelivr 和 Google 模型網址。

## 本機執行

```bash
python -m pip install -r requirements.txt
python main.py
```

開啟 http://localhost:8000，按「開啟攝影機」並允許權限。也可用 `PORT` 環境變數指定連接埠。瀏覽器攝影機需要 HTTPS 或 localhost；建議使用近期版本的 Chrome 或 Edge。

## 操作方式

- 張開手掌，向鏡像畫面的左側移動：上一張；向右移動：下一張。
- 只伸食指並維持約半秒：第一張；只伸小指並維持約半秒：最後一張。其餘四指的判定不包含拇指，拇指可自然放置。
- 上一張與下一張會在首尾循環；亦可使用四個按鈕切換。
- 使用「選擇自己的圖片」一次選取多張；圖片依選取順序顯示。光線、遮擋與手勢角度可能影響辨識。

## 部署至 Render

1. 將專案推送到 Git 儲存庫，在 Render 建立 Blueprint 並連接該儲存庫，使用 `render.yaml`；也可手動建立 Python Web Service。
2. Build Command 設為 `pip install -r requirements.txt`；Start Command 設為 `python main.py`。程式會監聽 `0.0.0.0` 與 Render 提供的 `PORT`。
3. 部署完成後，透過 Render 的 HTTPS 網址開啟並允許攝影機權限。確認部署環境及使用者網路能載入 CDN 與模型。

參考：[MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web)、[Render Web Services](https://render.com/docs/web-services)。

Windows 使用者也可雙擊 `start.bat`，保持命令視窗開啟，再用瀏覽器前往 http://localhost:8000。若使用 uv，也可執行 `uv run 1218-01`。若顯示連接埠已被使用，請關閉先前啟動的程式，或在 PowerShell 執行 `$env:PORT=8001; python main.py`，然後開啟 http://localhost:8001。

- 握拳時圖片變為半透明；張開手、手部離開畫面或關閉攝影機後恢復。

- 做出 OK 手勢（拇指與食指指尖靠近、其餘三指伸直）時圖片左右翻轉；解除手勢、手部離開畫面或關閉攝影機後恢復。

## 表情偵測

按「表情偵測」切換模式，允許攝影機並正面看向鏡頭。畫面顯示開心、難過、生氣或未明確辨識；切回「手勢偵測」可繼續控制圖片。表情是模型對臉部外觀的估計，不能判斷真實情緒，結果會受到光線與角度影響。

瀏覽器端額外使用 `face-api.js` 0.22.2，從 jsDelivr 載入套件及 Tiny Face Detector、Face Expression 模型；不需要額外安裝 Python 套件。手勢與表情模型皆需要網路下載，影像在瀏覽器內處理。
