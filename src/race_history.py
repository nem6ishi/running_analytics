"""過去の参加マラソン大会履歴データおよび集計モジュール

出場したマラソン大会の公式記録と Garmin の実測データ（距離・ペース・心拍・標高・シューズ等）を
統合し、大会記録ページ (docs/races.html) 用のデータを生成します。
※プライバシー配慮のため、氏名・ゼッケン番号・順位などの個人特定情報は掲載しません。
"""

from pathlib import Path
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
        "weather": "晴時々曇・スタート25.5℃ ➔ 最高27.8〜28.0℃（WBGT厳重警戒）",
        "shoes": "GEL-NIMBUS 28（予定）",
        "summary": "11/29ヨロンマラソン完走後の鎖骨骨折（保存療法）により安全最優先で欠場。当日は12月とは思えない最高27.8〜28.0℃の酷暑となり、40回の歴史で史上初の競技途中打ち切り（12:30決定・12:45終了＝グロス3:45:00）となった。出走28,522人中42.195km実完走はわずか702〜703人（約2.5%）、12:20中間点通過の20,074人が特例完走扱い。完全治癒後、2027年シーズンで再挑戦予定。",
        "highlights": [
            "鎖骨骨折（保存療法）の治療と完全復帰を最優先して欠場判断",
            "【大会記録】史上初の12:45（グロス3:45:00）競技途中打ち切り（最高気温27.8〜28.0℃・熱中症搬送相次ぐ）",
            "【大会記録】出走28,522人中、42.195km実完走は702〜703人（約2.5%）、中間点12:20通過の20,074人が特例完走扱い",
            "来季は10kmサブ50・中間ハーフ1:50〜1:52を経て、2027年ヨロンハーフ5:00/km（1:45:30）制圧を目指す",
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
        "allow_gps": True,
        "fit_filename": "25231221513_ACTIVITY.fit",
        "target_time_str": "1:59:59 (サブ2)",
        "official_time_str": "1:58:02",
        "official_time_sec": 7082,
        "weather": "晴時々曇・17〜21℃・北北西の風 8〜10m/s",
        "shoes": "GEL-NIMBUS 28",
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
            "grade_title": "中級者から上級者への扉を開いた完全出力一定・ネガティブフィニッシュ",
            "radar_scores": {
                "labels": ["スピード", "持久力", "起伏対応", "フォーム安定", "終盤余力"],
                "values": [88, 96, 98, 95, 97],
                "summary": "起伏対応(98)・終盤余力(97)・持久力(96)が突出した完成度。スピード(88)は軽量シューズ＆10kmサブ50強化でさらに伸長可能。",
            },
            "hr_zones": [
                {"zone": "Z1", "label": "<138", "pct": 0.0, "color": "bg-slate-600", "hex": "#475569"},
                {"zone": "Z2", "label": "138-147", "pct": 0.2, "color": "bg-emerald-500", "hex": "#10b981"},
                {"zone": "Z3", "label": "148-164", "pct": 1.3, "color": "bg-sky-500", "hex": "#0ea5e9"},
                {"zone": "Z4", "label": "165-176", "pct": 29.3, "color": "bg-amber-500", "hex": "#f59e0b"},
                {"zone": "Z5", "label": "177-196", "pct": 69.2, "color": "bg-rose-500", "hex": "#f43f5e"},
            ],
            "fastest_segments": [
                {"label": "最速 1km (下り)", "value": "4:58", "detail": "Lap 15 (-62m・HR 175)"},
                {"label": "最速 1km (終盤)", "value": "5:02", "detail": "Lap 21 (+24/-20m・HR 185)"},
                {"label": "最速 5km 区間", "value": "26:35", "detail": "Lap 15〜19 (平均 5:19/km)"},
                {"label": "最速 10km 区間", "value": "55:31", "detail": "Lap 1〜10 (平均 5:33/km)"},
            ],
            "peaking_snapshot": {
                "morning_tsb": "+5.6",
                "tsb_status": "フレッシュ / 絶好調圏",
                "pre_ctl": "21.5",
                "pre_atl": "15.9",
                "race_trimp": "328.3",
                "taper_recipe": "11/23 10kmドレスリハーサル(5:32/km) ➔ 11/25 水泳750m(着地衝撃ゼロ) ➔ 11/26〜28 完全休養＆カーボチャージ",
            },
            "plan_vs_actual": [
                {"phase": "序盤アップ (0〜3km)", "plan": "5:50〜5:55/km (HR 155-162)", "actual": "5:43/km (HR 176)", "verdict": "やや速め・移動興奮でHR高め", "badge": "bg-amber-500/20 text-amber-300"},
                {"phase": "前半巡航 (4〜9km)", "plan": "5:35〜5:40/km (HR 165-172)", "actual": "5:26/km (HR 177)", "verdict": "目標をキロ10秒上回る貯金", "badge": "bg-emerald-500/20 text-emerald-300"},
                {"phase": "激坂攻略 (10〜15km)", "plan": "上り5:50〜6:30 / 下り回収", "actual": "上り6:25-6:32 / 下り4:58-5:05", "verdict": "作戦100点・脚を完全温存", "badge": "bg-emerald-500/20 text-emerald-300"},
                {"phase": "終盤・ゴール (16〜21.4km)", "plan": "5:32〜5:35/km ➔ 1:59:59", "actual": "5:16/km ➔ 公式 1:58:02", "verdict": "目標約2分更新・鬼の加速！", "badge": "bg-amber-500/20 text-amber-300"},
            ],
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
            "deep_insights": [
                {
                    "icon": "⛰️",
                    "title": "激坂後の即座な心拍回復力",
                    "desc": "Lap14(+43m激坂・HR180)の直後、Lap15(-62m下り)を4:58/kmへ加速しながら心拍は175bpm(-5bpm)へ即座に回復。心肺の回復レスポンスが極めて優秀です。",
                },
                {
                    "icon": "⚡",
                    "title": "本番ブースト(+13bpm) ＆ 平地換算力",
                    "desc": "11/23練習10km(5:32/km・HR165)とほぼ同ペースながら、早朝移動・強風・起伏により+13bpm上昇。平地・好条件で走ればすでに1時間50〜52分相当の実力です。",
                },
                {
                    "icon": "🔥",
                    "title": "エネルギー消費 (1,399 kcal)",
                    "desc": "Z4〜Z5滞在98.5%の高強度のため糖質燃焼比率が高いレース展開。2時間弱をガス欠なしで走り切れたのは直前のカーボチャージ成功の証です。",
                },
            ],
            "operation_log": [
                {"label": "移動・前日条件", "value": "悪天候欠航により当日05:00臨時便 ➔ 09:50着 ➔ 11:00スタート（タフな当日入り）"},
                {"label": "気象・ウェア", "value": "晴時々曇 17〜21℃・北北西の強風 8〜10m/s / GEL-NIMBUS 28"},
                {"label": "身体・トラブル", "value": "レース中の右膝違和感ゼロ・エイド立ち止まりゼロ・胃腸トラブルなし"},
                {"label": "次回への教訓", "value": "当日朝入りでも前夜自宅熟睡＋水泳ピーキングは有効。スタート直後の高心拍対策に深呼吸・3km徹底抑制を継続"},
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
                    "desc": "GPS実測21.37km（公認+272m）のインコース取り改善で30〜60秒短縮可能。さらにクッション重視のGEL-NIMBUS 28から来季に軽量・高反発シューズをレース投入すれば、ハーフ1時間40〜45分切りが射程圏内。",
                },
            ],
        },
    },
]


def _extract_race_gps_track(fit_path: Path, max_points: int = 320) -> Optional[Dict[str, Any]]:
    """公認大会コースのFITファイルからGPSルート・マイルストーンを抽出する"""
    if not fit_path.exists():
        return None
    try:
        from fitparse import FitFile
    except ImportError:
        return None

    try:
        ff = FitFile(str(fit_path))
        raw_pts = []
        for r in ff.get_messages("record"):
            d = {f.name: f.value for f in r}
            lat_sc = d.get("position_lat")
            lon_sc = d.get("position_long")
            if lat_sc is None or lon_sc is None:
                continue
            lat = round(lat_sc * (180.0 / 2**31), 6)
            lon = round(lon_sc * (180.0 / 2**31), 6)
            dist_m = d.get("distance")
            dist_km = round(float(dist_m) / 1000.0, 2) if dist_m is not None else 0.0
            spd = d.get("enhanced_speed")
            if spd is None:
                spd = d.get("speed")
            pace_sec = None
            if spd is not None and float(spd) > 0.5:
                pace_sec = int(round(max(200.0, min(600.0, 1000.0 / float(spd)))))
            hr = d.get("heart_rate")
            hr_val = int(hr) if hr is not None else None
            alt = d.get("enhanced_altitude")
            if alt is None:
                alt = d.get("altitude")
            elev_m = round(float(alt), 1) if alt is not None else None
            raw_pts.append([lat, lon, dist_km, pace_sec, hr_val, elev_m])

        if len(raw_pts) < 2:
            return None

        # スタート直後の気圧高度計キャリブレーションスパイク補正 & 海抜マイナスオフセット補正
        stable_early = [pt[5] for pt in raw_pts if pt[5] is not None and 0.15 <= pt[2] <= 0.35]
        if stable_early:
            stable_early_sorted = sorted(stable_early)
            baseline_start = stable_early_sorted[len(stable_early_sorted) // 2]
            for pt in raw_pts:
                if pt[2] < 0.15 and pt[5] is not None and abs(pt[5] - baseline_start) > 8.0:
                    pt[5] = baseline_start
        valid_elevs = [pt[5] for pt in raw_pts if pt[5] is not None]
        if valid_elevs:
            min_elev = min(valid_elevs)
            if min_elev < 0.0:
                offset = -min_elev
                for pt in raw_pts:
                    if pt[5] is not None:
                        pt[5] = round(pt[5] + offset, 1)

        # 5kmごとのマイルストーン座標を抽出
        milestones = []
        next_km = 5
        for pt in raw_pts:
            if pt[2] >= next_km:
                milestones.append({
                    "km": next_km,
                    "lat": pt[0],
                    "lon": pt[1],
                    "hr": pt[4],
                    "elev": pt[5],
                })
                next_km += 5

        # 均等間引き（始点・終点を保持）
        n = len(raw_pts)
        if n > max_points:
            step = (n - 1) / (max_points - 1)
            indices = sorted({int(round(i * step)) for i in range(max_points - 1)} | {n - 1})
            sampled = [raw_pts[i] for i in indices]
        else:
            sampled = raw_pts

        return {
            "points": sampled,
            "milestones": milestones,
            "start": {"lat": raw_pts[0][0], "lon": raw_pts[0][1]},
            "finish": {"lat": raw_pts[-1][0], "lon": raw_pts[-1][1]},
            "total_points": n,
        }
    except Exception as exc:
        print(f"[race_history] Warning: GPS track extraction failed for {fit_path.name}: {exc}")
        return None


def prepare_race_history(
    df: pd.DataFrame,
    insights: Optional[List[Dict[str, Any]]] = None,
    data_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """大会履歴データにGarmin実測データを紐付け、サマリー統計と一覧を返す"""
    insight_by_date: Dict[str, Dict[str, Any]] = {}
    insight_by_id: Dict[Any, Dict[str, Any]] = {}
    if insights:
        for ins in insights:
            if ins.get("id") is not None:
                insight_by_id[ins["id"]] = ins
            d_str = ins.get("date")
            if d_str:
                prev = insight_by_date.get(d_str)
                if prev is None or (ins.get("distance_km") or 0) > (prev.get("distance_km") or 0):
                    insight_by_date[d_str] = ins

    df_by_date: Dict[str, Any] = {}
    if df is not None and not df.empty and "date_str" in df.columns:
        for _, row in df.iterrows():
            d_str = str(row["date_str"])
            prev_row = df_by_date.get(d_str)
            cur_dist = float(row["distance_km"]) if pd.notna(row.get("distance_km")) else 0.0
            prev_dist = float(prev_row["distance_km"]) if (prev_row is not None and pd.notna(prev_row.get("distance_km"))) else -1.0
            if prev_row is None or cur_dist > prev_dist:
                df_by_date[d_str] = row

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
        ins = insight_by_id.get(rec.get("activity_id")) or insight_by_date.get(rec["date"])
        row = df_by_date.get(rec["date"])

        if (ins or row is not None) and rec["status"] == "completed":
            item["activity_id"] = ins.get("id") if ins else None
            item["garmin_dist_km"] = (ins.get("distance_km") if ins else None) or (round(float(row["distance_km"]), 2) if row is not None and pd.notna(row.get("distance_km")) else None)
            item["garmin_time_str"] = (ins.get("duration_str") if ins else None) or (str(row["duration_str"]) if row is not None and pd.notna(row.get("duration_str")) else None)
            item["avg_pace_str"] = (ins.get("pace_str") if ins else None) or (str(row["pace_str"]) if row is not None and pd.notna(row.get("pace_str")) else None)
            item["avg_hr"] = (ins.get("avg_hr") if ins else None) or (int(row["avg_hr"]) if row is not None and pd.notna(row.get("avg_hr")) else None)
            item["max_hr"] = (ins.get("max_hr") if ins else None) or (int(row["max_hr"]) if row is not None and pd.notna(row.get("max_hr")) else None)

            cadence_val = None
            if ins and ins.get("cadence") is not None:
                cadence_val = int(round(float(ins["cadence"])))
            elif row is not None and pd.notna(row.get("avg_cadence")):
                cadence_val = int(round(float(row["avg_cadence"])))
            item["avg_cadence"] = cadence_val

            ascent_val = None
            if row is not None and pd.notna(row.get("elevation_gain")):
                ascent_val = int(round(float(row["elevation_gain"])))
            elif ins and ins.get("ascent") is not None:
                ascent_val = int(round(float(ins["ascent"])))
            item["ascent_m"] = ascent_val

            descent_val = None
            if row is not None and pd.notna(row.get("elevation_loss")):
                descent_val = int(round(float(row["elevation_loss"])))
            elif ins and ins.get("descent") is not None:
                descent_val = int(round(float(ins["descent"])))
            item["descent_m"] = descent_val

            shoe_val = (ins.get("shoes") if ins else None) or (str(row["gear_name"]) if row is not None and pd.notna(row.get("gear_name")) else None) or rec.get("shoes")
            item["shoes"] = shoe_val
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

        # 公認大会コースのみ明示許可フラグ(allow_gps)でGPSトラックを抽出
        item["gps_track"] = None
        if rec.get("allow_gps") and rec.get("fit_filename") and data_dir is not None:
            item["gps_track"] = _extract_race_gps_track(Path(data_dir) / rec["fit_filename"])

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
