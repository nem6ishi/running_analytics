"""過去の参加マラソン大会履歴データおよび集計モジュール

出場したマラソン大会の公式記録と Garmin の実測データ（距離・ペース・心拍・標高・シューズ等）を
統合し、大会記録ページ (docs/races.html) 用のデータを生成します。
※プライバシー配慮のため、氏名・ゼッケン番号・順位などの個人特定情報は掲載しません。
"""

from typing import Any, Dict, List, Optional
import pandas as pd


# ==============================================================================
# 🏆 参加マラソン大会マスターリスト（新しい大会を上に追記）
# ==============================================================================
RACE_RECORDS: List[Dict[str, Any]] = [
    {
        "id": "2026-12-06-naha",
        "date": "2026-12-06",
        "date_label": "2026年12月6日 (日)",
        "name": "第40回記念 NAHAマラソン",
        "location": "沖縄県那覇市・南部",
        "category": "full",
        "category_label": "フルマラソン",
        "official_distance_km": 42.195,
        "status": "dns",
        "status_label": "欠場（怪我のため見送り）",
        "target_time_str": "4:29:59 (サブ4.5)",
        "official_time_str": "--:--:--",
        "official_time_sec": None,
        "weather": "最高27℃予想・暑さ指数厳重警戒",
        "shoes": "ゲルニンバス（予定）",
        "summary": "11/29ヨロンマラソン完走後の鎖骨骨折（保存療法）により安全最優先で欠場。当日は大会史上最高気温レベル（27℃予想・WBGT危険基準による途中打ち切り警戒）の異例高温戦となった。完全治癒後、2027年大会でリベンジ予定。",
        "highlights": [
            "鎖骨骨折（保存療法）の治療と完全復帰を最優先して欠場判断",
            "来季は10kmサブ50・ハーフ1時間40分台を経て、NAHAフルでサブ4〜サブ4.5を狙う",
        ],
        "splits": [],
    },
    {
        "id": "2026-11-29-yoron",
        "date": "2026-11-29",
        "date_label": "2026年11月29日 (日)",
        "name": "第33回 ヨロンマラソン 2026",
        "location": "鹿児島県与論町（与論島）",
        "category": "half",
        "category_label": "ハーフマラソン",
        "official_distance_km": 21.0975,
        "status": "completed",
        "status_label": "完走・目標達成（サブ2突破）",
        "target_time_str": "1:59:59 (サブ2)",
        "official_time_str": "1:58:02",
        "official_time_sec": 7082,
        "weather": "晴時々曇・17〜21℃・北北西の風 8〜10m/s",
        "shoes": "ゲルニンバス",
        "summary": "悪天候による当日早朝移動・強風・コースの7割が坂（獲得標高+193m）というタフな条件をはねのけ、公式記録1時間58分02秒でサブ2を約2分上回る完全達成。2大激坂（+45m/+43m）を心拍一定でやり過ごし、後半5.4kmでキロ20秒加速する圧巻のネガティブスプリット（有酸素デカップリング -0.70%）。",
        "highlights": [
            "公式記録 1:58:02（Garmin実測 21.37km / 1:58:00 / 平均 5:31/km）でサブ2達成",
            "上り・平坦・下りの3地形すべてで平均心拍差わずか 0.8 bpm 以内の完全出力一定走法",
            "16km以降を平均 5:16/km（Lap21 5:02/km ➔ ラスト 4:39/km）で押し切るネガティブフィニッシュ",
            "エイドでの立ち止まりロスほぼゼロ、VO2max 52.0 到達",
        ],
        "splits": [
            {"label": "0〜5 km", "time": "27:59", "pace": "5:36/km", "hr": 176, "note": "早朝移動直後の冷静な入り"},
            {"label": "5〜10 km", "time": "27:31", "pace": "5:30/km", "hr": 177, "note": "4〜9kmを5:26/kmで安定貯金"},
            {"label": "10〜15 km", "time": "28:41", "pace": "5:44/km", "hr": 178, "note": "2大激坂(+45m/+43m)を上り温存・下り4:58回収"},
            {"label": "15〜20 km", "time": "27:01", "pace": "5:24/km", "hr": 182, "note": "激坂越え後に区間最速（ピッチ178固定）"},
            {"label": "20〜21.37 km", "time": "06:46", "pace": "4:56/km", "hr": 186, "note": "Lap21 5:02/km ➔ ラスト4:39/kmスパート"},
        ],
        "detailed_report": {
            "grade": "SS",
            "grade_title": "中級者から上級者への扉を開いた完全出力一定・ネガティブフィニッシュ",
            "key_metrics": [
                {
                    "label": "有酸素デカップリング",
                    "value": "-0.70%",
                    "sub": "前半EF 1.020 ➔ 後半EF 1.027（後半に効率上昇）",
                    "accent": "text-emerald-400",
                },
                {
                    "label": "フォーム・心拍安定性",
                    "value": "±2.95 spm",
                    "sub": "ピッチ 177.2±2.95 / 心拍 178.2±4.73 bpm",
                    "accent": "text-teal-300",
                },
                {
                    "label": "エイド・停止ロス",
                    "value": "約 14 秒",
                    "sub": "移動 1:57:46 / 経過 1:58:00（立ち止まりゼロ）",
                    "accent": "text-sky-300",
                },
                {
                    "label": "高心拍ゾーン維持",
                    "value": "98.5%",
                    "sub": "Z4 (29.3%) ＋ Z5 (69.2%)・VO2max 52.0到達",
                    "accent": "text-rose-300",
                },
            ],
            "terrain_breakdown": [
                {
                    "name": "⛰️ 上り (+2%以上)",
                    "dist": "7.41 km (34.7%)",
                    "pace": "5:46/km",
                    "hr": "178.8 bpm",
                    "cadence": "176.1 spm",
                    "stride": "1.00 m",
                },
                {
                    "name": "🛣️ 平坦 (-2〜+2%)",
                    "dist": "6.21 km (29.1%)",
                    "pace": "5:29/km",
                    "hr": "178.0 bpm",
                    "cadence": "177.4 spm",
                    "stride": "1.03 m",
                },
                {
                    "name": "🚀 下り (-2%以下)",
                    "dist": "7.74 km (36.2%)",
                    "pace": "5:18/km",
                    "hr": "178.4 bpm",
                    "cadence": "178.0 spm",
                    "stride": "1.07 m",
                },
            ],
            "terrain_comment": "コースの70.9%が上りか下りというタフな地形でありながら、3地形すべての平均心拍差がわずか 0.8 bpm 以内。上りで歩幅を 1.00m に縮めて脚を温存し、下りでブレーキをかけずに 1.07m へ解放して回収した完璧な出力一定走法です。",
            "quarter_splits": [
                {"label": "第1区間 (0.0〜5.3km)", "pace": "5:36/km", "hr": "175.9", "ef": "1.015", "cadence": "175.9 spm", "note": "移動直後の慎重な入り"},
                {"label": "第2区間 (5.3〜10.7km)", "pace": "5:37/km", "hr": "176.6", "ef": "1.007", "cadence": "177.1 spm", "note": "完全イーブン巡航"},
                {"label": "第3区間 (10.7〜16.0km)", "pace": "5:36/km", "hr": "177.9", "ef": "1.002", "cadence": "176.9 spm", "note": "2大激坂をイーブン消化"},
                {"label": "第4区間 (16.0〜21.4km)", "pace": "5:16/km", "hr": "182.7", "ef": "1.040", "cadence": "179.0 spm", "note": "キロ20秒加速＆最高効率"},
            ],
            "growth_points": [
                {
                    "title": "前半〜中盤にまだ3〜4分の貯金余地",
                    "desc": "第4区間でキロ20秒上げられたことから、単独の記録狙いなら序盤〜中盤を 5:25/km 前後で入っても押し切れる余力あり（平坦好条件ならすでに1時間50分台前半相当）。",
                },
                {
                    "title": "序盤の心拍コントロールと低心拍土台の強化",
                    "desc": "早朝移動と強風・興奮によりスタート直後から176bpmへ上昇（練習10km比 +13bpm）。今後のZone 2（138〜148bpm）ロング走で1回拍出量を高め、同じペースをより低い心拍で巡航できるエンジンへ進化させる。",
                },
                {
                    "title": "最短コース取り ＆ 軽量反発シューズの伸びしろ",
                    "desc": "GPS実測21.37km（公認+272m）のインコース取り改善で30〜60秒短縮可能。さらにクッション重視のゲルニンバスから来季に軽量・高反発シューズをレース投入すれば、ハーフ1時間40〜45分切りが射程圏内。",
                },
            ],
        },
    },
]


def prepare_race_history(
    df: pd.DataFrame,
    insights: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """大会履歴データにGarmin実測データを紐付け、サマリー統計と一覧を返す"""
    insight_by_date: Dict[str, Dict[str, Any]] = {}
    if insights:
        for ins in insights:
            d_str = ins.get("date")
            if d_str:
                insight_by_date[d_str] = ins

    enriched_races: List[Dict[str, Any]] = []
    completed_count = 0
    dns_count = 0
    best_by_cat: Dict[str, Optional[Dict[str, Any]]] = {
        "full": None,
        "half": None,
        "10k": None,
    }

    for rec in RACE_RECORDS:
        item = dict(rec)
        ins = insight_by_date.get(rec["date"])

        if ins and rec["status"] == "completed":
            item["activity_id"] = ins.get("id")
            item["garmin_dist_km"] = ins.get("distance_km")
            item["garmin_time_str"] = ins.get("duration_str")
            item["avg_pace_str"] = ins.get("pace_str")
            item["avg_hr"] = ins.get("avg_hr")
            item["max_hr"] = ins.get("max_hr")
            item["avg_cadence"] = ins.get("avg_cadence")
            item["ascent_m"] = ins.get("ascent")
            item["descent_m"] = ins.get("descent")
            item["shoes"] = ins.get("shoes") or rec.get("shoes")
        else:
            item["activity_id"] = None
            item["garmin_dist_km"] = None
            item["garmin_time_str"] = None
            item["avg_pace_str"] = None
            item["avg_hr"] = None
            item["max_hr"] = None
            item["avg_cadence"] = None
            item["ascent_m"] = None
            item["descent_m"] = None

        if rec["status"] == "completed":
            completed_count += 1
            cat = rec["category"]
            sec = rec.get("official_time_sec")
            if cat in best_by_cat and sec is not None:
                prev = best_by_cat[cat]
                if prev is None or sec < prev["official_time_sec"]:
                    best_by_cat[cat] = {
                        "time_str": rec["official_time_str"],
                        "official_time_sec": sec,
                        "race_name": rec["name"],
                        "date": rec["date"],
                    }
        elif rec["status"] == "dns":
            dns_count += 1

        enriched_races.append(item)

    return {
        "races": enriched_races,
        "summary": {
            "total_entries": len(enriched_races),
            "completed_count": completed_count,
            "dns_count": dns_count,
            "best_full": best_by_cat["full"],
            "best_half": best_by_cat["half"],
            "best_10k": best_by_cat["10k"],
        },
    }
