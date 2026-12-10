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
        "summary": "11/29ヨロンマラソン完走後の鎖骨骨折（保存療法）により、完全治癒と2027年シーズンへの万全復帰を最優先して欠場。当日は12月としては異例の酷暑となり、40回の歴史で史上初の途中打ち切りとなるサバイバルレースだった。",
        "dns_facts": [
            {"label": "当日最高気温", "value": "27.8〜28.0℃", "sub": "スタート9:00時点で25.5℃・WBGT厳重警戒", "accent": "text-amber-300"},
            {"label": "史上初の途中打切", "value": "12:45 終了", "sub": "12:30決定・グロス 3:45:00 で競技終了", "accent": "text-rose-400"},
            {"label": "42.195km 実完走率", "value": "約 2.5%", "sub": "出走28,522人中 702〜703人（中間点12:20通過 20,074人特例完走）", "accent": "text-sky-300"},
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
        "pace_sub": "GAP平坦換算 5:18/km相当",
        "dist_sub": "公認21.0975km (+272m)",
        "summary": "当日05:00臨時便・強風・コースの7割が坂（獲得標高+193m）というタフな条件で、公式1時間58分02秒のサブ2を約2分上回る完全達成。全地形で心拍差0.8bpm以内の出力一定走法を貫き、後半に効率が上がる圧巻のネガティブスプリットで締めくくった。",
        "splits": [],
        "detailed_report": {
            "key_metrics": [
                {
                    "label": "有酸素デカップリング",
                    "value": "-0.70%",
                    "sub": "前半EF 1.020 ➔ 後半EF 1.027（終盤に効率上昇）",
                    "accent": "text-emerald-400",
                },
                {
                    "label": "GAP 平坦換算実力",
                    "value": "5:18 /km",
                    "sub": "獲得+193m補正・平坦ハーフ 1:51〜1:52相当",
                    "accent": "text-amber-300",
                },
                {
                    "label": "1拍前進距離 (m/beat)",
                    "value": "1.02 ➔ 1.12",
                    "sub": "2026実績 1.02m ➔ 2027 5:00/km目標 1.12m",
                    "accent": "text-sky-300",
                },
                {
                    "label": "実戦遂行 ＆ 心肺回復",
                    "value": "14秒 / -5bpm",
                    "sub": "停止ロス14秒・激坂Lap14後 下り4:58で即回復",
                    "accent": "text-rose-300",
                },
            ],
            "phase_analysis": [
                {
                    "phase": "0〜3 km",
                    "role": "アップ区間",
                    "actual_pace": "5:43/km",
                    "actual_hr": "176",
                    "actual_ef": "1.01",
                    "verdict": "やや速め・移動興奮でHR高め",
                    "badge": "bg-amber-500/20 text-amber-300",
                    "target_2027": "5:10〜5:15/km",
                    "target_hr_2027": "HR 160-168",
                },
                {
                    "phase": "3〜10 km",
                    "role": "前半巡航",
                    "actual_pace": "5:26/km",
                    "actual_hr": "177",
                    "actual_ef": "1.01",
                    "verdict": "事前プラン比 -10秒/km の貯金",
                    "badge": "bg-emerald-500/20 text-emerald-300",
                    "target_2027": "4:55〜5:00/km",
                    "target_hr_2027": "HR 172-176",
                },
                {
                    "phase": "10〜15 km",
                    "role": "2大激坂 (+45/+43m)",
                    "actual_pace": "5:44/km",
                    "actual_hr": "178",
                    "actual_ef": "1.00",
                    "verdict": "上り6:25温存・下り4:58回収で100点",
                    "badge": "bg-emerald-500/20 text-emerald-300",
                    "target_2027": "5:10〜5:15/km",
                    "target_hr_2027": "上5:45 / 下4:35",
                },
                {
                    "phase": "15〜21.4 km",
                    "role": "終盤加速",
                    "actual_pace": "5:16/km",
                    "actual_hr": "183",
                    "actual_ef": "1.04",
                    "verdict": "キロ20秒加速（Lap21 5:02 ➔ ラスト4:39）",
                    "badge": "bg-amber-500/20 text-amber-300",
                    "target_2027": "4:48〜4:55/km",
                    "target_hr_2027": "➔ 1:45:30 制圧",
                },
            ],
            "terrain_breakdown": [
                {
                    "name": "⛰️ 上り (+2%以上)",
                    "dist": "7.41 km (34.7%)",
                    "pace": "5:46/km",
                    "gap": "5:16/km",
                    "hr": "178.8",
                    "cadence": "176.1",
                    "stride": "1.00 m",
                },
                {
                    "name": "🛣️ 平坦 (-2〜+2%)",
                    "dist": "6.21 km (29.1%)",
                    "pace": "5:29/km",
                    "gap": "5:29/km",
                    "hr": "178.0",
                    "cadence": "177.4",
                    "stride": "1.03 m",
                },
                {
                    "name": "🚀 下り (-2%以下)",
                    "dist": "7.74 km (36.2%)",
                    "pace": "5:18/km",
                    "gap": "5:25/km",
                    "hr": "178.4",
                    "cadence": "178.0",
                    "stride": "1.07 m",
                },
            ],
            "terrain_comment": "コースの70.9%が坂でありながら全3地形の心拍差はわずか 0.8 bpm 以内。上りは歩幅1.00mで脚を温存し、下りは1.07mへ解放して回収した理想的な出力一定走法。",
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
                "taper_recipe": "11/23 10kmドレスリハーサル(5:32/km) ➔ 11/25 水泳750m(衝撃ゼロ) ➔ 11/26〜28 完全休養＆カーボ",
            },
            "target_blueprint": {
                "title": "🎯 2027 ヨロン 1:45:30（5:00/km）攻略：−12分32秒 短縮設計図",
                "subtitle": "2026実績 1:58:02 (5:31/km) ➔ 2027目標 1:45:30 (5:00/km)｜4要因の合計設計 −13分00秒",
                "factors": [
                    {
                        "label": "① 有酸素 ＆ LT巡航力の底上げ",
                        "gain": "−8分30秒",
                        "pct": 65,
                        "hex": "#10b981",
                        "text_cls": "text-emerald-400",
                        "detail": "10kmサブ50→46〜47分台＋毎週LSDで平坦巡航 5:29 ➔ 4:55/km へ引き上げ",
                    },
                    {
                        "label": "② 軽量・高反発レースシューズ投入",
                        "gain": "−2分00秒",
                        "pct": 15,
                        "hex": "#f59e0b",
                        "text_cls": "text-amber-300",
                        "detail": "練習用 GEL-NIMBUS 28 から軽量カーボン系へ切替（ランニングエコノミー +1.5〜2%）",
                    },
                    {
                        "label": "③ 前半〜中盤のペーシング最適化",
                        "gain": "−1分30秒",
                        "pct": 12,
                        "hex": "#38bdf8",
                        "text_cls": "text-sky-300",
                        "detail": "終盤にキロ20秒上げるほど残った余力を3〜15kmの巡航へ適正配分",
                    },
                    {
                        "label": "④ 最短インコース取り",
                        "gain": "−1分00秒",
                        "pct": 8,
                        "hex": "#a78bfa",
                        "text_cls": "text-violet-300",
                        "detail": "GPS実測 21.37km（公認+272m）を 21.15km 前後へ短縮（−220m削減）",
                    },
                ],
                "form_actual": "177.2 spm × 1.02 m（HR 178 / 1.02 m/beat）",
                "form_target": "180 spm × 1.11 m（HR 178 / 1.12 m/beat｜+9cm/歩）",
                "roadmap": "2027春：10kmサブ50 ＆ 中間ハーフ 1:50〜1:52 ➔ 秋：10km 46〜47分台 ➔ 11月：ヨロン 1:45:30 (5:00/km)",
            },
            "operation_chips": [
                {"icon": "🚢", "label": "当日入り実績", "value": "05:00臨時便でも前夜自宅熟睡＋水泳調整が有効"},
                {"icon": "🦵", "label": "身体コンディション", "value": "右膝違和感ゼロ・胃腸トラブルなし・VO2max 52.0"},
                {"icon": "🍚", "label": "補給・エネルギー", "value": "消費1,399kcal（Z4-Z5 98.5%）をカーボ成功でガス欠ゼロ"},
                {"icon": "🎯", "label": "次回への教訓", "value": "スタート直後の深呼吸と最初の3km徹底抑制を継続"},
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
