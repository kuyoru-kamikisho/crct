# Latelan Backend

`kamikisho` 前端的轻量级数据统计与热搜后端服务，基于 **FastAPI + SQLite (`data.db`)**。

## 安装与启动

```powershell
cd e:\code\crct\latelan
pip install -r requirements.txt
# 直接指定端口启动（支持 --host / -p / --port / --reload）
python main.py --port 8000
# 或开发热重载模式
python main.py --host 0.0.0.0 --port 9000 --reload
```

启动后可访问：
- API 文档：`http://127.0.0.1:8000/docs`
- 统计概览：`http://127.0.0.1:8000/api/stats`
- 热搜列表：`http://127.0.0.1:8000/api/search/hot`

## 接口说明

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `POST` | `/api/visit` | 访问上报（记录浏览器品牌、IP、时间、同 IP 总访问量；同一 IP 1 分钟内最多计 1 次） |
| `POST` | `/api/click` | 链接点击上报（记录站点名称、URL、分类、点击次数） |
| `POST` | `/api/search` | 搜索关键字上报（忽略空值与 `tamago` 彩蛋） |
| `GET` | `/api/search/hot?limit=8` | 获取全站热搜关键字 Top N |
| `GET` | `/api/stats?top=20` | 获取访问、浏览器、链接点击、热搜汇总 |
