from typing import Dict, Any, List, Optional
import math
from datetime import datetime, timedelta, date
from pathlib import Path
import pandas as pd
from config import (
    TARGET_DISTANCE_KM,
    TARGET_TIME_SEC,
    TARGET_PACE_SEC,
    TARGET_LABEL,
    HALF_RACE_NAME,
    HALF_RACE_DATE,
    HALF_DISTANCE_KM,
    HALF_TARGET_TIME_SEC,
    HALF_TARGET_PACE_SEC,
    HALF_TARGET_LABEL,
    HALF_OFFICIAL_TIME_STR,
    FULL_RACE_NAME,
    FULL_RACE_DATE,
    FULL_DISTANCE_KM,
    FULL_TARGET_TIME_SEC,
    FULL_TARGET_PACE_SEC,
    FULL_TARGET_LABEL,
    FULL_RACE_STATUS,
    WARMUP_DISTANCE_KM,
)
from .parser import seconds_to_pace_str, seconds_to_time_str
from .coach import calculate_activity_insights
from .vdot import calculate_vdot, get_training_paces, predict_race_times_vdot
from .profile import get_hr_params, get_vo2max_summary
from .load import compute_training_load, compute_zone_distribution


def compute_overview_stats(df: pd.DataFrame) -> Dict[str, Any]:
    """全体の累積・平均KPIを計算"""
    total_dist = df["distance_km"].sum()
    total_runs = len(df)
    total_sec = df["duration_sec"].sum()
    total_cal = df["calories"].sum()

    avg_pace_sec = df["avg_pace_sec"].mean()
    avg_hr = df["avg_hr"].mean()
    avg_cadence = df["avg_cadence"].mean()
    avg_stride = df["stride_length_m"].mean()

    best_pace_sec = df["avg_pace_sec"].min()
    max_dist = df["distance_km"].max()

    # 総時間を "○○時間○○分" 形式に
    hours = total_sec // 3600
    minutes = (total_sec % 3600) // 60
    total_time_str = f"{hours}時間{minutes}分"

    # 有酸素効率 (速度 / 心拍数 * 100)
    speed_kmh = 3600.0 / df["avg_pace_sec"]
    aei_series = (speed_kmh / df["avg_hr"]) * 100.0
    avg_aei = aei_series.mean()

    # 期間 (YYYY.MM - YYYY.MM)
    start_date = df["datetime"].min().strftime("%Y.%m")
    end_date = df["datetime"].max().strftime("%Y.%m")
    date_range = f"{start_date} - {end_date}"

    return {
        "total_distance_km": round(total_dist, 1),
        "total_runs": total_runs,
        "total_time_str": total_time_str,
        "total_calories": f"{total_cal:,}",
        "avg_pace_str": seconds_to_pace_str(avg_pace_sec),
        "avg_pace_sec": round(avg_pace_sec, 1),
        "avg_pace_min": round(avg_pace_sec / 60.0, 2),
        "avg_hr": round(avg_hr),
        "avg_cadence": round(avg_cadence),
        "avg_stride_m": round(avg_stride, 2),
        "avg_aei": round(avg_aei, 2),
        "best_pace_str": seconds_to_pace_str(best_pace_sec),
        "max_dist_km": round(max_dist, 2),
        "date_range": date_range,
    }


def compute_monthly_stats(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """月別の走行実績を集計"""
    monthly = (
        df.groupby("year_month")
        .agg(
            distance_km=("distance_km", "sum"),
            runs=("distance_km", "count"),
            avg_pace_sec=("avg_pace_sec", "mean"),
            avg_hr=("avg_hr", "mean"),
            calories=("calories", "sum"),
            duration_sec=("duration_sec", "sum"),
        )
        .reset_index()
    )

    monthly_list = []
    for _, row in monthly.iterrows():
        monthly_list.append(
            {
                "month": row["year_month"],
                "distance_km": round(row["distance_km"], 1),
                "runs": int(row["runs"]),
                "avg_pace_str": seconds_to_pace_str(row["avg_pace_sec"]),
                "avg_pace_sec": round(row["avg_pace_sec"], 1),
                "avg_hr": round(row["avg_hr"]),
                "calories": int(row["calories"]),
                "time_str": seconds_to_time_str(int(row["duration_sec"])),
            }
        )
    return monthly_list


def compute_personal_records(df: pd.DataFrame) -> Dict[str, Any]:
    """自己ベスト（PR）記録を抽出"""
    # 1. 最長距離
    max_dist_row = df.loc[df["distance_km"].idxmax()]
    # 2. 最速平均ペース
    best_pace_row = df.loc[df["avg_pace_sec"].idxmin()]
    # 3. 5kmベスト（4.5km〜6.0kmのアクティビティで最速ペース）
    df_5k = df[(df["distance_km"] >= 4.5) & (df["distance_km"] <= 6.0)]
    if not df_5k.empty:
        best_5k_row = df_5k.loc[df_5k["avg_pace_sec"].idxmin()]
        best_5k_time = seconds_to_time_str(int(round(best_5k_row["avg_pace_sec"] * 5.0)))
        best_5k_date = best_5k_row["date_str"]
        best_5k_pace = best_5k_row["pace_str"]
    else:
        best_5k_time = seconds_to_time_str(int(round(best_pace_row["avg_pace_sec"] * 5.0)))
        best_5k_date = best_pace_row["date_str"]
        best_5k_pace = best_pace_row["pace_str"]

    # 4. 最高有酸素効率 (AEI)
    speed_kmh = 3600.0 / df["avg_pace_sec"]
    aei_series = (speed_kmh / df["avg_hr"]) * 100.0
    best_aei_idx = aei_series.idxmax()
    best_aei_row = df.loc[best_aei_idx]
    best_aei_val = round(float(aei_series.loc[best_aei_idx]), 2)

    # 5. 月間最多走行距離
    monthly = df.groupby("year_month")["distance_km"].sum()
    max_month = monthly.idxmax()
    max_month_dist = round(float(monthly.max()), 1)

    return {
        "longest_dist": {
            "val": f"{round(float(max_dist_row['distance_km']), 2)} km",
            "date": max_dist_row["date_str"],
            "pace": max_dist_row["pace_str"],
            "time": max_dist_row["duration_str"],
        },
        "best_pace": {
            "val": f"{best_pace_row['pace_str']} /km",
            "date": best_pace_row["date_str"],
            "dist": f"{round(float(best_pace_row['distance_km']), 2)} km",
            "hr": f"{int(best_pace_row['avg_hr'])} bpm",
        },
        "best_5k": {
            "val": best_5k_time,
            "date": best_5k_date,
            "pace": f"{best_5k_pace} /km",
        },
        "best_aei": {
            "val": best_aei_val,
            "date": best_aei_row["date_str"],
            "pace": best_aei_row["pace_str"],
            "hr": f"{int(best_aei_row['avg_hr'])} bpm",
        },
        "best_month": {
            "val": f"{max_month_dist} km",
            "date": max_month,
        },
    }


def compute_race_predictions(df: pd.DataFrame, current_vdot: float = 40.0) -> List[Dict[str, Any]]:
    """VDOTに基づく科学的レース予想タイム"""
    vdot_preds = predict_race_times_vdot(current_vdot)
    results = []
    targets = [
        ("5km", 5.0, "⚡"),
        ("10km", 10.0, "🏃"),
        ("ハーフマラソン", 21.0975, "🏅"),
        ("フルマラソン", 42.195, "👑"),
    ]
    for name, d, icon in targets:
        if name in vdot_preds:
            p = vdot_preds[name]
            results.append({
                "name": name,
                "icon": icon,
                "distance_km": d,
                "time_str": p["time_str"],
                "pace_str": p["pace_str"],
            })
    return results


def _filter_vdot_eligible_runs(df: pd.DataFrame) -> pd.DataFrame:
    """VDOT算出に適した中〜高強度ランを抽出（意図的な低心拍LSDやウォーク混じりスロージョグを除外）"""
    valid_runs = df[df["distance_km"] >= 3.0].copy()
    if valid_runs.empty:
        valid_runs = df[df["distance_km"] >= 1.0].copy()
    if valid_runs.empty:
        return valid_runs

    # 意図的な低心拍LSD（平均心拍150以下 または 平均ペース6:40/kmより遅い有酸素ベース走）は
    # タイムのみから算出するダニエルズ式VDOTを不当に引き下げるため除外する
    if "avg_hr" in valid_runs.columns and "avg_pace_sec" in valid_runs.columns:
        quality_runs = valid_runs[
            ~((valid_runs["avg_hr"] > 0) & (valid_runs["avg_hr"] <= 150))
            & (valid_runs["avg_pace_sec"] <= 400.0)
        ].copy()
        if not quality_runs.empty:
            return quality_runs

    return valid_runs


def compute_vdot_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    """全走行データから VDOT スコアと 5大トレーニングペース（E / M / T / I / R）を算出"""
    valid_runs = _filter_vdot_eligible_runs(df)
    
    if valid_runs.empty:
        default_paces = get_training_paces(40.0)
        return {
            "current_vdot": 40.0,
            "peak_vdot": 40.0,
            "paces": default_paces,
            "race_predictions": predict_race_times_vdot(40.0)
        }

    # 各アクティビティの VDOT 計算
    vdots = []
    for _, row in valid_runs.iterrows():
        d_m = row["distance_km"] * 1000.0
        t_s = row["duration_sec"]
        v = calculate_vdot(d_m, t_s)
        if v > 0:
            vdots.append((row["datetime"], v))

    if not vdots:
        return {"current_vdot": 40.0, "peak_vdot": 40.0, "paces": get_training_paces(40.0), "race_predictions": predict_race_times_vdot(40.0)}

    peak_vdot = max(v for _, v in vdots)

    # 直近走力: 本来のダニエルズ式定義に従い、直近60日以内（該当がなければ直近5走）の最高VDOTを採用
    # （練習ペース走やアップ込みランとの平均で本番走力が不当に引き下げられるのを防止）
    latest_dt = max(dt for dt, _ in vdots)
    cutoff_dt = latest_dt - timedelta(days=60)
    recent_window = [v for dt, v in vdots if dt >= cutoff_dt]
    if not recent_window:
        recent_window = [v for _, v in vdots[-5:]]
    current_vdot = round(max(recent_window), 1)

    paces = get_training_paces(current_vdot)
    race_preds = predict_race_times_vdot(current_vdot)

    return {
        "current_vdot": current_vdot,
        "peak_vdot": round(peak_vdot, 1),
        "paces": paces,
        "race_predictions": race_preds,
    }


def compute_sub50_progress(df: pd.DataFrame, insights: List[Dict[str, Any]], current_vdot: float) -> Dict[str, Any]:
    """10km 50分（サブ50）達成プログレストラッカー"""
    # 1. サブ50 (5:00/km以内) を連続維持できた過去最長距離
    max_sustained_km = 0.0
    latest_sustained_km = 0.0
    for act in insights:
        ev = act.get("evaluation", {})
        s = ev.get("sub50_sustained_km", 0.0)
        if s > max_sustained_km:
            max_sustained_km = s

    if insights:
        latest_sustained_km = insights[-1].get("evaluation", {}).get("sub50_sustained_km", 0.0)

    # 2. 現在の推定 10km タイム (VDOTベース)
    vdot_preds = predict_race_times_vdot(current_vdot)
    ten_k_info = vdot_preds.get("10km", {})
    est_10k_sec = ten_k_info.get("time_sec", 3120.0)
    est_10k_time_str = ten_k_info.get("time_str", "52:00")
    est_10k_pace_str = ten_k_info.get("pace_str", "5:12")

    # 3. 目標 (3000秒 = 50:00) とのギャップ
    gap_time_sec = est_10k_sec - TARGET_TIME_SEC
    gap_pace_sec = (est_10k_sec / TARGET_DISTANCE_KM) - TARGET_PACE_SEC

    if gap_time_sec <= 0:
        gap_status = "目標ペース圏内 (50分切り可能)"
        gap_color = "text-emerald-400"
        gap_badge = "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
        gap_time_str = f"-{abs(int(round(gap_time_sec)))}秒 (クリア)"
        gap_pace_str = f"-{abs(int(round(gap_pace_sec)))}秒/km"
    else:
        gap_status = f"あと {int(round(gap_time_sec // 60))}分{int(round(gap_time_sec % 60)):02d}秒 短縮が必要"
        gap_color = "text-amber-400"
        gap_badge = "bg-amber-500/20 text-amber-300 border-amber-500/40"
        gap_time_str = f"+{int(round(gap_time_sec // 60))}分{int(round(gap_time_sec % 60)):02d}秒"
        gap_pace_str = f"+{int(round(gap_pace_sec))}秒/km"

    # 進捗率 (60分=0%, 50分=100%)
    progress_pct = max(10.0, min(100.0, round(((3600.0 - est_10k_sec) / 600.0) * 100.0, 1)))

    return {
        "target_label": TARGET_LABEL,
        "target_time_str": "50:00",
        "target_pace_str": "5:00 /km",
        "est_10k_time_str": est_10k_time_str,
        "est_10k_pace_str": est_10k_pace_str,
        "gap_time_str": gap_time_str,
        "gap_pace_str": gap_pace_str,
        "gap_status": gap_status,
        "gap_color": gap_color,
        "gap_badge": gap_badge,
        "progress_pct": progress_pct,
        "max_sustained_km": round(max_sustained_km, 1),
        "latest_sustained_km": round(latest_sustained_km, 1),
    }


def compute_sub50_forecast(
    df: pd.DataFrame,
    current_vdot: float,
    target_vdot: float = 40.8,
    window_days: int = 90,
) -> Dict[str, Any]:
    """10km 50分（VDOT 40.8）到達予測推計

    直近のアクティビティ（直近90日、不足時は直近全データ）のVDOT推移から線形回帰を行い、
    1日あたりの成長率（傾き）から目標到達見込み日数・日付を算出します。
    """
    if df.empty or current_vdot <= 0:
        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": 0.0,
            "monthly_growth": 0.0,
            "days_to_target": None,
            "predicted_date_str": "--",
            "status": "insufficient_data",
            "status_label": "データ不足",
            "status_badge": "bg-slate-800 text-slate-400 border-slate-700",
            "desc": "予測推計に必要な走行データが不足しています。",
            "sample_runs": 0,
        }

    # 3.0km 以上の有効ラン（意図的な低心拍LSDは除外）
    valid_runs = _filter_vdot_eligible_runs(df)

    if valid_runs.empty:
        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": 0.0,
            "monthly_growth": 0.0,
            "days_to_target": None,
            "predicted_date_str": "--",
            "status": "insufficient_data",
            "status_label": "データ不足",
            "status_badge": "bg-slate-800 text-slate-400 border-slate-700",
            "desc": "距離3km以上の有効な走行データが不足しています。",
            "sample_runs": 0,
        }

    latest_dt = valid_runs["datetime"].max()
    latest_date = latest_dt.date()
    start_dt = latest_dt - timedelta(days=window_days)

    recent_runs = valid_runs[valid_runs["datetime"] >= start_dt].copy()
    # 直近90日のデータが5件未満なら直近180日または全有効データを使用
    if len(recent_runs) < 5:
        wider_start = latest_dt - timedelta(days=180)
        recent_runs = valid_runs[valid_runs["datetime"] >= wider_start].copy()
        if len(recent_runs) < 5:
            recent_runs = valid_runs.tail(15).copy()

    points = []
    base_dt = recent_runs["datetime"].min()
    for _, row in recent_runs.iterrows():
        d_m = float(row["distance_km"]) * 1000.0
        t_s = float(row["duration_sec"])
        v = calculate_vdot(d_m, t_s)
        if v > 0:
            days = (row["datetime"] - base_dt).total_seconds() / 86400.0
            points.append((days, v))

    if len(points) < 2:
        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": 0.0,
            "monthly_growth": 0.0,
            "days_to_target": None,
            "predicted_date_str": "--",
            "status": "insufficient_data",
            "status_label": "データ不足",
            "status_badge": "bg-slate-800 text-slate-400 border-slate-700",
            "desc": "回帰分析に必要なデータポイントが不足しています。",
            "sample_runs": len(points),
        }

    # 最小二乗法
    n = len(points)
    sum_x = sum(p[0] for p in points)
    sum_y = sum(p[1] for p in points)
    mean_x = sum_x / n
    mean_y = sum_y / n
    denom = sum((p[0] - mean_x) ** 2 for p in points)

    slope = (sum((p[0] - mean_x) * (p[1] - mean_y) for p in points) / denom) if denom > 1e-9 else 0.0
    monthly_growth = round(slope * 30.0, 2)

    # 既に目標到達済みか？
    if current_vdot >= target_vdot:
        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": round(slope, 4),
            "monthly_growth": monthly_growth,
            "days_to_target": 0,
            "predicted_date_str": "達成済み",
            "status": "achieved",
            "status_label": "目標走力 到達済み",
            "status_badge": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
            "desc": f"現在の走力 (VDOT {current_vdot}) は既にサブ50基準 (VDOT {target_vdot}) をクリアしています！",
            "sample_runs": n,
        }

    # 傾き判定
    if slope > 0.0001:
        rem_vdot = target_vdot - current_vdot
        days_to_target = max(1, int(math.ceil(rem_vdot / slope)))
        predicted_date = latest_date + timedelta(days=days_to_target)
        pred_str = predicted_date.strftime("%Y年%m月%d日")
        growth_sign = f"+{monthly_growth}" if monthly_growth > 0 else f"{monthly_growth}"

        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": round(slope, 4),
            "monthly_growth": monthly_growth,
            "days_to_target": days_to_target,
            "predicted_date_str": pred_str,
            "status": "on_track",
            "status_label": f"約 {days_to_target} 日後 ({pred_str}頃) 到達予測",
            "status_badge": "bg-sky-500/20 text-sky-300 border-sky-500/40",
            "desc": f"直近の成長傾向（月間 {growth_sign} VDOT）を維持した場合、約 {days_to_target} 日後（{pred_str}頃）にサブ50相当走力（VDOT {target_vdot}）へ到達する見込みです。",
            "sample_runs": n,
        }
    else:
        return {
            "target_vdot": target_vdot,
            "current_vdot": current_vdot,
            "slope_per_day": round(slope, 4),
            "monthly_growth": monthly_growth,
            "days_to_target": None,
            "predicted_date_str": "--",
            "status": "stagnant",
            "status_label": "現状維持・停滞トレンド",
            "status_badge": "bg-amber-500/20 text-amber-300 border-amber-500/40",
            "desc": "直近のVDOTトレンドは横ばい〜微減傾向です。現状ペースの維持では到達予測の算出が難しいため、Tペース（閾値走）などのポイント練習で刺激を入れましょう。",
            "sample_runs": n,
        }


def compute_gear_stats(df: pd.DataFrame, lifespan_km: float = 600.0) -> List[Dict[str, Any]]:
    """シューズ（ギア）別の累計走行距離、寿命進捗率、交換推奨ステータスを集計"""
    if df.empty:
        return []

    # 「シューズ」または「gear_name」列をチェック
    shoe_col = None
    if "シューズ" in df.columns:
        shoe_col = "シューズ"
    elif "gear_name" in df.columns:
        shoe_col = "gear_name"

    if not shoe_col:
        return []

    # シューズ名ごとにグルーピング
    gear_groups: Dict[str, List[Any]] = {}
    for _, row in df.iterrows():
        raw_name = str(row.get(shoe_col, "")).strip()
        if not raw_name or raw_name.lower() in ["nan", "none", ""]:
            continue

        if raw_name not in gear_groups:
            gear_groups[raw_name] = []
        gear_groups[raw_name].append(row)

    if not gear_groups:
        return []

    results = []
    for shoe_name, rows in gear_groups.items():
        sub_df = pd.DataFrame(rows)
        total_dist = round(float(sub_df["distance_km"].sum()), 1)
        runs_count = len(sub_df)
        first_used = str(sub_df["date_str"].min())
        last_used = str(sub_df["date_str"].max())
        avg_dist_per_run = round(total_dist / runs_count, 1) if runs_count > 0 else 0.0
        avg_pace_sec = float(sub_df["avg_pace_sec"].mean()) if "avg_pace_sec" in sub_df.columns else 0.0
        avg_pace_str = seconds_to_pace_str(avg_pace_sec) if avg_pace_sec > 0 else "--:--"
        avg_cadence = round(float(sub_df["avg_cadence"].mean()), 1) if "avg_cadence" in sub_df.columns else 0.0
        avg_stride_m = round(float(sub_df["stride_length_m"].mean()), 2) if "stride_length_m" in sub_df.columns else 0.0
        avg_hr = int(round(float(sub_df["avg_hr"].mean()))) if "avg_hr" in sub_df.columns else 0

        lifespan_pct = min(100.0, round((total_dist / lifespan_km) * 100.0, 1))
        remaining_km = max(0.0, round(lifespan_km - total_dist, 1))
        needs_replacement = total_dist >= lifespan_km

        is_retired = shoe_name in ["ウエーブライダー GTX 2"]

        if is_retired:
            status_label = "廃棄済み (普段履き併用で寿命全う)"
            status_color = "text-slate-400"
            status_badge = "bg-slate-800 text-slate-400 border-slate-700"
            lifespan_pct = 100.0
            remaining_km = 0.0
        elif needs_replacement:
            status_label = "交換推奨 (寿命到達)"
            status_color = "text-rose-400"
            status_badge = "bg-rose-500/20 text-rose-300 border-rose-500/40"
        elif total_dist >= lifespan_km * 0.8:
            status_label = "交換準備推奨"
            status_color = "text-amber-400"
            status_badge = "bg-amber-500/20 text-amber-300 border-amber-500/40"
        else:
            status_label = "良好 (現役エース)"
            status_color = "text-emerald-400"
            status_badge = "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"

        # 現役シューズに対するレース当日残量シミュレーション (大規模改善7)
        yoron_proj_km = round(total_dist + 55.0, 1) if not is_retired else total_dist
        yoron_proj_pct = min(100.0, round((yoron_proj_km / lifespan_km) * 100.0, 1))
        naha_finish_km = round(total_dist + 55.0 + 21.1 + 5.0 + 42.2, 1) if not is_retired else total_dist
        naha_finish_pct = min(100.0, round((naha_finish_km / lifespan_km) * 100.0, 1))
        post_naha_remaining_km = max(0.0, round(lifespan_km - naha_finish_km, 1))

        results.append({
            "name": shoe_name,
            "total_distance_km": total_dist,
            "runs": runs_count,
            "first_used": first_used,
            "last_used": last_used,
            "avg_dist_per_run": avg_dist_per_run,
            "avg_pace_str": avg_pace_str,
            "avg_cadence": avg_cadence,
            "avg_stride_m": avg_stride_m,
            "avg_hr": avg_hr,
            "lifespan_km": lifespan_km,
            "lifespan_pct": lifespan_pct,
            "remaining_km": remaining_km,
            "needs_replacement": needs_replacement,
            "is_retired": is_retired,
            "status_label": status_label,
            "status_color": status_color,
            "status_badge": status_badge,
            "yoron_proj_km": yoron_proj_km,
            "yoron_proj_pct": yoron_proj_pct,
            "naha_finish_km": naha_finish_km,
            "naha_finish_pct": naha_finish_pct,
            "post_naha_remaining_km": post_naha_remaining_km,
            "est_retire_period": "2027年2月〜3月頃",
        })

    # 最終使用日の新しい順（現役シューズが先頭）でソート
    results.sort(key=lambda x: str(x.get("last_used", "")), reverse=True)
    return results


def compute_calendar_heatmap(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """カレンダーヒートマップ用デイリー集計データ (直近1年間・週境界アライン)"""
    if df.empty:
        return []

    # 日付ごとの集計（最新のactivity_idも取得）
    daily = (
        df.groupby("date_str")
        .agg(
            distance_km=("distance_km", "sum"),
            runs=("distance_km", "count"),
            avg_pace_sec=("avg_pace_sec", "mean"),
            avg_hr=("avg_hr", "mean"),
        )
        .reset_index()
    )

    # 各日付の最新アクティビティID（インデックス）を取得
    date_to_id = {}
    for i, row in df.iterrows():
        date_to_id[row["date_str"]] = int(i)

    daily_map = {
        row["date_str"]: {
            "activity_id": date_to_id.get(row["date_str"]),
            "distance_km": round(float(row["distance_km"]), 2),
            "runs": int(row["runs"]),
            "pace_str": seconds_to_pace_str(row["avg_pace_sec"]),
            "avg_hr": int(row["avg_hr"]),
        }
        for _, row in daily.iterrows()
    }

    start_dt = df["datetime"].min().date()
    end_dt = df["datetime"].max().date()

    # 直近約1年 (370日) を上限とする
    max_history_days = 370
    earliest_allowed = end_dt - timedelta(days=max_history_days)
    if start_dt < earliest_allowed:
        start_dt = earliest_allowed

    min_start = end_dt - timedelta(days=150)
    if start_dt > min_start:
        start_dt = min_start

    # 週の開始曜日（月曜日: weekday=0）にアライン
    aligned_start = start_dt - timedelta(days=start_dt.weekday())
    # 週の終了曜日（日曜日: weekday=6）にアライン
    aligned_end = end_dt + timedelta(days=(6 - end_dt.weekday()))

    weekday_jp_map = ["月", "火", "水", "木", "金", "土", "日"]

    heatmap_list = []
    curr = aligned_start
    while curr <= aligned_end:
        date_str = curr.strftime("%Y-%m-%d")
        is_future = curr > end_dt
        weekday_idx = curr.weekday()
        weekday_jp = weekday_jp_map[weekday_idx]
        date_jp = f"{curr.year}年{curr.month}月{curr.day}日 ({weekday_jp})"

        if date_str in daily_map and not is_future:
            info = daily_map[date_str]
            heatmap_list.append({
                "date": date_str,
                "date_jp": date_jp,
                "year": curr.year,
                "month": curr.month,
                "day": curr.day,
                "weekday": weekday_idx,
                "weekday_jp": weekday_jp,
                "is_future": False,
                "is_first_day": curr.day == 1,
                "distance_km": info["distance_km"],
                "activity_id": info.get("activity_id"),
                "runs": info["runs"],
                "pace_str": info["pace_str"],
                "avg_hr": info["avg_hr"],
            })
        else:
            heatmap_list.append({
                "date": date_str,
                "date_jp": date_jp,
                "year": curr.year,
                "month": curr.month,
                "day": curr.day,
                "weekday": weekday_idx,
                "weekday_jp": weekday_jp,
                "is_future": is_future,
                "is_first_day": curr.day == 1,
                "distance_km": 0.0,
                "runs": 0,
                "pace_str": "--:--",
                "avg_hr": 0,
            })
        curr += timedelta(days=1)

    return heatmap_list


def compute_weekly_workload(df: pd.DataFrame) -> Dict[str, Any]:
    """週間走行負荷と怪我予防（前週比+10%ルール）を計算"""
    df_temp = df.copy()
    df_temp["week_str"] = df_temp["datetime"].dt.to_period("W-MON").apply(lambda r: r.start_time.strftime("%m/%d週"))
    
    weekly = (
        df_temp.groupby("week_str", sort=False)
        .agg(
            distance_km=("distance_km", "sum"),
            runs=("distance_km", "count"),
            avg_hr=("avg_hr", "mean"),
        )
        .reset_index()
    )

    recent_8 = weekly.tail(8)
    labels = recent_8["week_str"].tolist()
    distances = [round(float(d), 1) for d in recent_8["distance_km"]]
    runs = [int(r) for r in recent_8["runs"]]

    current_week_dist = distances[-1] if distances else 0.0
    prev_week_dist = distances[-2] if len(distances) >= 2 else current_week_dist

    if prev_week_dist > 0:
        ratio_pct = round((current_week_dist / prev_week_dist) * 100)
    else:
        ratio_pct = 100

    if ratio_pct <= 75:
        status = "リカバリー・減量週"
        status_color = "text-sky-400"
        status_badge = "bg-sky-500/10 text-sky-300 border-sky-500/20"
        desc = f"前週比 {ratio_pct}%。疲労を抜き、関節・筋肉の超回復を促すリカバリー週です。"
    elif 76 <= ratio_pct <= 112:
        status = "適正トレーニング負荷"
        status_color = "text-emerald-400"
        status_badge = "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
        desc = f"前週比 {ratio_pct}%。走力向上と怪我予防の黄金比（前週比±10%以内）を維持できています。"
    elif 113 <= ratio_pct <= 130:
        status = "増量・強化週"
        status_color = "text-amber-400"
        status_badge = "bg-amber-500/10 text-amber-300 border-amber-500/20"
        desc = f"前週比 {ratio_pct}%。走行量を意図的に引き上げています。入念なストレッチと睡眠を確保してください。"
    else:
        status = "急激な走行量増加注意"
        status_color = "text-rose-400"
        status_badge = "bg-rose-500/10 text-rose-300 border-rose-500/20"
        desc = f"前週比 {ratio_pct}%。急激な距離増（130%超）はランナー膝等の障害リスクを高めます。無理せず休息日を挟みましょう。"

    return {
        "labels": labels,
        "distances": distances,
        "runs": runs,
        "current_week_dist": current_week_dist,
        "prev_week_dist": prev_week_dist,
        "ratio_pct": ratio_pct,
        "status": status,
        "status_color": status_color,
        "status_badge": status_badge,
        "desc": desc,
    }


def compute_form_evolution(df: pd.DataFrame) -> Dict[str, Any]:
    """月別の平均ピッチ（spm）と平均歩幅（m）の推移 ＋ ペース帯別バイオメカニクス分析（大規模改善7）"""
    monthly_form = (
        df.groupby("year_month")
        .agg(
            cadence=("avg_cadence", "mean"),
            stride=("stride_length_m", "mean"),
            speed=("avg_pace_sec", lambda s: (3600.0 / s).mean()),
        )
        .reset_index()
    )

    # 全ランの速度×ピッチ×歩幅 散布図データ
    scatter_points: List[Dict[str, Any]] = []
    shoe_col = "シューズ" if "シューズ" in df.columns else ("gear_name" if "gear_name" in df.columns else None)
    for i, row in df.iterrows():
        p_sec = float(row.get("avg_pace_sec", 0.0))
        cad = float(row.get("avg_cadence", 0.0))
        st_m = float(row.get("stride_length_m", 0.0))
        if p_sec <= 0 or cad <= 120 or st_m <= 0.5:
            continue
        sp_kmh = round(3600.0 / p_sec, 2)
        shoe_name = str(row.get(shoe_col, "")).strip() if shoe_col else ""
        scatter_points.append({
            "id": int(i),
            "date": str(row.get("date_str", "")),
            "distance_km": round(float(row.get("distance_km", 0.0)), 2),
            "pace_sec": round(p_sec, 1),
            "pace_str": seconds_to_pace_str(p_sec),
            "speed_kmh": sp_kmh,
            "cadence": round(cad, 1),
            "stride_m": round(st_m, 2),
            "avg_hr": int(round(float(row.get("avg_hr", 0)))),
            "shoe": shoe_name,
        })

    # 4つの速度ゾーン別バイオメカニクス集計
    zone_defs = [
        ("🚀 Sub-50 / 高速巡航域", "< 5:20/km", 0.0, 320.0, "text-rose-400", "bg-rose-500/15 border-rose-500/30 text-rose-300"),
        ("🔥 ハーフ目標 / LT巡航域", "5:20〜5:39/km", 320.0, 340.0, "text-amber-400", "bg-amber-500/15 border-amber-500/30 text-amber-300"),
        ("🏃 フルMペース / 中強度域", "5:40〜6:14/km", 340.0, 375.0, "text-sky-400", "bg-sky-500/15 border-sky-500/30 text-sky-300"),
        ("🐢 有酸素E / LSD域", "6:15/km〜", 375.0, 9999.0, "text-emerald-400", "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"),
    ]
    pace_zones: List[Dict[str, Any]] = []
    for z_name, z_range, p_min, p_max, z_color, z_badge in zone_defs:
        sub = df[(df["avg_pace_sec"] >= p_min) & (df["avg_pace_sec"] < p_max) & (df["avg_cadence"] > 120)]
        if len(sub) > 0:
            avg_c = round(float(sub["avg_cadence"].mean()), 1)
            avg_s = round(float(sub["stride_length_m"].mean()), 2)
            avg_p = seconds_to_pace_str(float(sub["avg_pace_sec"].mean()))
            avg_h = int(round(float(sub["avg_hr"].mean())))
        else:
            avg_c, avg_s, avg_p, avg_h = 0.0, 0.0, "--:--", 0
        pace_zones.append({
            "name": z_name,
            "range_label": z_range,
            "runs": int(len(sub)),
            "avg_pace_str": avg_p,
            "avg_cadence": avg_c,
            "avg_stride_m": avg_s,
            "avg_hr": avg_h,
            "color": z_color,
            "badge": z_badge,
        })

    # アクティブ目標に対する「ピッチ × 歩幅」黄金マトリクス
    target_matrix = [
        {
            "goal": "🎯 10km サブ50 (50:00)",
            "target_pace": "4:58/km (201.3m/分)",
            "combo_primary": "178 spm × 1.13 m",
            "combo_alt": "180 spm × 1.12 m",
            "status_badge": "bg-rose-500/20 text-rose-300 border-rose-500/40",
            "status_text": "⚡ 歩幅あと+8〜9cm（流し＆1km交代走でエコノミー強化）",
        },
        {
            "goal": "🏁 2027 ヨロンハーフ (1:45:30)",
            "target_pace": "5:00/km (200.0m/分)",
            "combo_primary": "180 spm × 1.11 m",
            "combo_alt": "178 spm × 1.12 m",
            "status_badge": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
            "status_text": "🎯 2026実績(177.2spm × 1.02m)から1歩+9cm伸長で制圧",
        },
    ]

    return {
        "months": monthly_form["year_month"].tolist(),
        "cadences": [round(float(c), 1) for c in monthly_form["cadence"]],
        "strides": [round(float(s), 2) for s in monthly_form["stride"]],
        "speeds_kmh": [round(float(sp), 2) for sp in monthly_form["speed"]],
        "scatter_points": scatter_points,
        "pace_zones": pace_zones,
        "target_matrix": target_matrix,
    }


def compute_rolling_volume(df: pd.DataFrame, window_days: int = 30) -> Dict[str, Any]:
    """各日における過去N日間（デフォルト30日間＝過去1ヶ月）のスライディングウィンドウ合計走行距離と回数を集計"""
    if df.empty:
        return {
            "dates": [],
            "volumes": [],
            "runs": [],
            "daily_distances": [],
            "current_volume": 0.0,
            "peak_volume": 0.0,
            "mean_volume": 0.0,
            "window_days": window_days,
        }

    daily = (
        df.groupby("date_str")
        .agg(
            distance_km=("distance_km", "sum"),
            runs=("distance_km", "count")
        )
    )

    min_date = df["datetime"].min().date()
    max_date = df["datetime"].max().date()

    all_dates = pd.date_range(min_date, max_date, freq="D")
    df_daily = pd.DataFrame(index=all_dates)
    df_daily["distance_km"] = 0.0
    df_daily["runs"] = 0

    for d_str, row in daily.iterrows():
        dt = pd.to_datetime(d_str)
        if dt in df_daily.index:
            df_daily.loc[dt, "distance_km"] = float(row["distance_km"])
            df_daily.loc[dt, "runs"] = int(row["runs"])

    # ローリング集計 (window=window_days, min_periods=1)
    df_daily["rolling_dist"] = df_daily["distance_km"].rolling(window=window_days, min_periods=1).sum()
    df_daily["rolling_runs"] = df_daily["runs"].rolling(window=window_days, min_periods=1).sum()

    dates = [d.strftime("%Y-%m-%d") for d in df_daily.index]
    volumes = [round(float(v), 2) for v in df_daily["rolling_dist"]]
    rolling_runs = [int(r) for r in df_daily["rolling_runs"]]
    daily_distances = [round(float(d), 2) for d in df_daily["distance_km"]]

    current_volume = volumes[-1] if volumes else 0.0
    peak_volume = round(float(df_daily["rolling_dist"].max()), 2) if not df_daily.empty else 0.0
    mean_volume = round(float(df_daily["rolling_dist"].mean()), 2) if not df_daily.empty else 0.0

    return {
        "dates": dates,
        "volumes": volumes,
        "runs": rolling_runs,
        "daily_distances": daily_distances,
        "current_volume": current_volume,
        "peak_volume": peak_volume,
        "mean_volume": mean_volume,
        "window_days": window_days,
    }


def _extract_post_warmup_summary(act: Optional[Dict[str, Any]], warmup_km: float = WARMUP_DISTANCE_KM) -> Dict[str, Any]:
    """アクティビティの1〜3kmウォームアップ区間と3km以降の本練習区間（Quality Zone）を分離集計
    ※LSD走や単一巡航イージージョグなど、全行程が1つの有酸素目的の練習はアップ分割せず全区間を本練習として集計
    """
    if not act:
        return {
            "has_split": False,
            "warmup_km": 0.0,
            "warmup_pace_str": "--:--",
            "warmup_hr": 0,
            "main_km": 0.0,
            "main_pace_str": "--:--",
            "main_pace_sec": 0.0,
            "main_hr": 0,
            "fastest_lap_str": "--:--",
            "fastest_lap_idx": 0,
            "cooldown_km": 0.0,
            "cooldown_pace_str": "--:--",
            "laps_summary": [],
            "is_lsd_or_single": False,
            "session_type_label": "通常走",
        }

    laps = (act.get("distance_series") or {}).get("laps") or []
    valid_laps = [l for l in laps if l.get("distance_km", 0) >= 0.3]

    ws = (act.get("analysis") or {}).get("workout_structure") or {}
    ws_type = str(ws.get("type", ""))
    is_lsd = ("LSD" in ws_type) or ws.get("is_lsd", False) or ("LSD" in str(act.get("title", "")))
    is_easy_jog = ("持続走" in ws_type or "ジョグ" in ws_type) and (int(act.get("avg_hr", 0)) <= 145)

    # LSD または 単一低強度イージージョグの場合: アップ区間は存在せず全行程が本練習
    if is_lsd or is_easy_jog or not valid_laps or act.get("distance_km", 0) <= warmup_km + 0.5:
        fastest_lap = min(valid_laps, key=lambda x: x.get("pace_sec", 9999)) if valid_laps else {}
        session_label = "本格LSD（全区間 有酸素土台構築）" if is_lsd else ("イージージョグ（全区間 有酸素巡航）" if is_easy_jog else "単一巡航走")
        return {
            "has_split": False,
            "is_lsd_or_single": True,
            "session_type_label": session_label,
            "warmup_km": 0.0,
            "warmup_pace_str": "--:--",
            "warmup_hr": 0,
            "main_km": round(float(act.get("distance_km", 0)), 2),
            "main_pace_str": act.get("pace_str", "--:--"),
            "main_pace_sec": float(act.get("pace_sec", 0.0)),
            "main_hr": int(act.get("avg_hr", 0)),
            "fastest_lap_str": fastest_lap.get("pace_str", act.get("max_pace_str", "--:--")),
            "fastest_lap_idx": fastest_lap.get("lap_index", 1),
            "cooldown_km": 0.0,
            "cooldown_pace_str": "--:--",
            "laps_summary": valid_laps,
        }

    wu_laps = []
    post_laps = []
    acc_km = 0.0
    for l in valid_laps:
        if acc_km < warmup_km - 0.15:
            wu_laps.append(l)
            acc_km += float(l.get("distance_km", 0))
        else:
            post_laps.append(l)

    if not post_laps:
        post_laps = valid_laps[-1:]
        wu_laps = valid_laps[:-1]

    # 最終ラップが明確なクールダウン（直前より25秒以上遅い、またはrole_tagにクールダウンを含む）の場合は本練習集計から分離可能にする
    cooldown_laps = []
    main_laps = list(post_laps)
    if len(post_laps) >= 2:
        last_l = post_laps[-1]
        prev_l = post_laps[-2]
        role_tag = str(last_l.get("role_tag", ""))
        if "クールダウン" in role_tag or (last_l.get("pace_sec", 0) - prev_l.get("pace_sec", 0) >= 25):
            cooldown_laps = [last_l]
            main_laps = post_laps[:-1]

    def _agg_laps(lap_list: List[Dict[str, Any]]):
        if not lap_list:
            return 0.0, 0.0, "--:--", 0
        tot_d = sum(float(x.get("distance_km", 0)) for x in lap_list)
        if tot_d <= 0:
            return 0.0, 0.0, "--:--", 0
        # 距離加重平均ペース
        tot_sec = sum(float(x.get("pace_sec", 0)) * float(x.get("distance_km", 0)) for x in lap_list)
        avg_p = tot_sec / tot_d
        hrs = [float(x.get("avg_hr", 0)) for x in lap_list if x.get("avg_hr", 0) > 0]
        avg_h = int(round(sum(hrs) / len(hrs))) if hrs else 0
        return round(tot_d, 2), round(avg_p, 1), seconds_to_pace_str(avg_p), avg_h

    wu_km, _, wu_pace_str, wu_hr = _agg_laps(wu_laps)
    main_km, main_pace_sec, main_pace_str, main_hr = _agg_laps(main_laps)
    cd_km, _, cd_pace_str, _ = _agg_laps(cooldown_laps)

    fastest_lap = min(valid_laps, key=lambda x: x.get("pace_sec", 9999))

    return {
        "has_split": True,
        "is_lsd_or_single": False,
        "session_type_label": ws_type or "ポイント走",
        "warmup_km": wu_km,
        "warmup_pace_str": wu_pace_str,
        "warmup_hr": wu_hr,
        "main_km": main_km,
        "main_pace_str": main_pace_str,
        "main_pace_sec": main_pace_sec,
        "main_hr": main_hr,
        "fastest_lap_str": fastest_lap.get("pace_str", "--:--"),
        "fastest_lap_idx": fastest_lap.get("lap_index", 1),
        "cooldown_km": cd_km,
        "cooldown_pace_str": cd_pace_str,
        "laps_summary": valid_laps,
    }


def compute_three_pillars(
    df: pd.DataFrame,
    insights: List[Dict[str, Any]],
    current_vdot: float,
    sub50_progress: Dict[str, Any],
) -> Dict[str, Any]:
    """トップページの核となる「3大種目目標（11/29ヨロンハーフ・12/6 NAHAフル・10kmサブ50）」の進捗・実戦KPIを算出"""
    today = date.today()
    latest_act_date = df["datetime"].max().date() if not df.empty else today
    ref_date = max(today, latest_act_date)

    half_dt = datetime.strptime(HALF_RACE_DATE, "%Y-%m-%d").date()
    full_dt = datetime.strptime(FULL_RACE_DATE, "%Y-%m-%d").date()

    days_to_half = max(0, (half_dt - ref_date).days)
    days_to_full = max(0, (full_dt - ref_date).days)

    # 遠征・移動オフ日 (2026年10月〜11月)
    kanto_off_dates = {
        "2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02",
        "2026-11-06", "2026-11-07", "2026-11-08",
        "2026-11-13",
        "2026-11-20", "2026-11-21",
    }

    # ヨロンハーフまでに那覇で走れる実質日数と想定ポイント練習回数
    available_days_to_half = 0
    curr_d = ref_date + timedelta(days=1)
    while curr_d < half_dt:
        if curr_d.strftime("%Y-%m-%d") not in kanto_off_dates:
            available_days_to_half += 1
        curr_d += timedelta(days=1)
    est_sessions_to_half = max(1, round(available_days_to_half * 0.42))  # 週3回ペース換算

    vdot_preds = predict_race_times_vdot(current_vdot)
    half_pred = vdot_preds.get("ハーフマラソン", {"time_sec": 6900, "time_str": "1:55:00", "pace_str": "5:27"})
    full_pred = vdot_preds.get("フルマラソン", {"time_sec": 14400, "time_str": "4:00:00", "pace_str": "5:41"})

    # 3km以降（または全体）での「ハーフ目標ペース (5:38/km = 338秒以内)」連続維持最長距離 ＆ ベスト本練習
    max_half_pace_km = 0.0
    best_half_session_str = "--"
    for act in insights:
        laps = (act.get("distance_series") or {}).get("laps") or []
        cur_km = 0.0
        for l in laps:
            if l.get("pace_sec", 999) <= 340.0:  # 5:40/km 以内
                cur_km += float(l.get("distance_km", 0))
                if cur_km > max_half_pace_km:
                    max_half_pace_km = round(cur_km, 1)
                    best_half_session_str = f"{act['date']} ({l['pace_str']}/km)"
            else:
                cur_km = 0.0

    # フルマラソン向け指標: 最長走破距離 ＆ 12km以上のロング走における有酸素安定度
    max_dist_km = round(float(df["distance_km"].max()), 2) if not df.empty else 0.0
    long_runs = [a for a in insights if a.get("distance_km", 0) >= 12.0]
    if long_runs:
        best_long = max(long_runs, key=lambda x: x.get("distance_km", 0))
        long_run_summary = f"{best_long['distance_km']}km ({best_long['duration_str']} / 平均HR {best_long['avg_hr']}bpm)"
    else:
        long_run_summary = f"最長 {max_dist_km}km"

    # ハーフ実績検出 & 終了判定
    half_act = next((a for a in insights if a.get("date") == HALF_RACE_DATE), None)
    half_is_completed = half_act is not None
    half_is_ended = (ref_date > half_dt) or half_is_completed

    # ハーフ進捗率
    est_half_sec = float(half_pred.get("time_sec", 7000))
    half_gap_sec = est_half_sec - HALF_TARGET_TIME_SEC
    if half_is_completed:
        half_status = "👑 目標完全達成！"
        half_badge = "bg-amber-500/20 text-amber-300 border-amber-500/40"
        half_strategy_note = "完走達成済み（詳細は大会記録タブを参照）"
    elif half_gap_sec <= 0:
        half_status = f"目標圏内 ({seconds_to_time_str(abs(int(half_gap_sec)))} 余裕)"
        half_badge = "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
        half_strategy_note = "0-3km アップ(5:15) ➔ 平坦巡航 4:55/km ➔ 激坂温存＆下り4:35回収で 1:45:30 制圧"
    else:
        half_status = f"目標まであと {seconds_to_time_str(int(half_gap_sec))}"
        half_badge = "bg-amber-500/20 text-amber-300 border-amber-500/40"
        half_strategy_note = "春に10kmサブ50＆中間ハーフ1:50〜52 ➔ 秋に10km46〜47分台＆LT 4:45〜4:55/kmへ引き上げ"
    half_reach_pct = min(100.0, max(15.0, round((max_dist_km / HALF_DISTANCE_KM) * 100.0, 1)))

    # フル進捗率 & 終了判定
    full_is_dns = (FULL_RACE_STATUS == "dns")
    full_is_ended = (ref_date > full_dt) or full_is_dns
    est_full_sec = float(full_pred.get("time_sec", 15000))
    full_gap_sec = est_full_sec - FULL_TARGET_TIME_SEC
    if full_is_dns:
        full_status = "🩹 欠場"
        full_badge = "bg-slate-800 text-slate-300 border-slate-700"
        full_strategy_note = "欠場済み（詳細は大会記録タブを参照）"
    elif full_gap_sec <= 0:
        full_status = f"VDOT理論値クリア (脚作り {round((max_dist_km / 30.0) * 100)}%)"
        full_badge = "bg-sky-500/20 text-sky-300 border-sky-500/40"
        full_strategy_note = "イーブンペース＆補給徹底で目標達成を狙う"
    else:
        full_status = f"あと {seconds_to_time_str(int(full_gap_sec))} 短縮"
        full_badge = "bg-amber-500/20 text-amber-300 border-amber-500/40"
        full_strategy_note = "ロング走と有酸素ベース構築で持久力を底上げ"
    full_dist_pct = min(100.0, round((max_dist_km / FULL_DISTANCE_KM) * 100.0, 1))

    active_goal_count = 1 + (0 if half_is_ended else 1) + (0 if full_is_ended else 1)

    return {
        "ref_date": ref_date.strftime("%Y-%m-%d"),
        "active_goal_count": active_goal_count,
        "half_marathon": {
            "race_name": HALF_RACE_NAME,
            "race_date": "2027.11月下旬予定",
            "is_completed": half_is_completed,
            "is_ended": half_is_ended,
            "official_time_str": HALF_OFFICIAL_TIME_STR if half_is_completed else None,
            "actual_dist_km": half_act["distance_km"] if half_is_completed else None,
            "actual_pace_str": half_act["pace_str"] if half_is_completed else None,
            "actual_avg_hr": half_act["avg_hr"] if half_is_completed else None,
            "actual_max_hr": half_act["max_hr"] if half_is_completed else None,
            "actual_ascent_m": half_act.get("ascent", 193) if half_is_completed else None,
            "days_left": days_to_half,
            "available_days": available_days_to_half,
            "est_sessions_left": est_sessions_to_half,
            "target_label": HALF_TARGET_LABEL,
            "target_time_str": seconds_to_time_str(HALF_TARGET_TIME_SEC),
            "target_pace_str": "5:00 /km (平坦巡航 4:55)",
            "est_time_str": half_pred.get("time_str", "--"),
            "est_pace_str": half_pred.get("pace_str", "--"),
            "sustained_pace_km": max_half_pace_km,
            "longest_dist_km": max_dist_km,
            "dist_reach_pct": half_reach_pct,
            "status_label": half_status,
            "status_badge": half_badge,
            "strategy_note": half_strategy_note,
        },
        "full_marathon": {
            "race_name": FULL_RACE_NAME,
            "race_date": "2026.12.06 (日)",
            "is_dns": full_is_dns,
            "is_ended": full_is_ended,
            "days_left": days_to_full,
            "target_label": FULL_TARGET_LABEL,
            "target_time_str": "4:29:59",
            "target_pace_str": "6:23 /km (巡航 6:18〜6:23)",
            "est_time_str": full_pred.get("time_str", "--"),
            "est_pace_str": full_pred.get("pace_str", "--"),
            "longest_dist_km": max_dist_km,
            "long_run_summary": long_run_summary,
            "dist_reach_pct": full_dist_pct,
            "status_label": full_status,
            "status_badge": full_badge,
            "strategy_note": full_strategy_note,
        },
        "ten_k": {
            "race_name": "10km サブ50目標",
            "target_label": TARGET_LABEL,
            "target_time_str": "50:00",
            "target_pace_str": "5:00 /km",
            "est_time_str": sub50_progress["est_10k_time_str"],
            "est_pace_str": sub50_progress["est_10k_pace_str"],
            "gap_time_str": sub50_progress["gap_time_str"],
            "gap_pace_str": sub50_progress["gap_pace_str"],
            "gap_status": sub50_progress["gap_status"],
            "progress_pct": sub50_progress["progress_pct"],
            "max_sustained_km": sub50_progress["max_sustained_km"],
            "latest_sustained_km": sub50_progress["latest_sustained_km"],
            "current_vdot": current_vdot,
        },
    }


def compute_hall_of_fame(df: pd.DataFrame, insights: List[Dict[str, Any]]) -> Dict[str, Any]:
    """全アクティビティから4部門（10km最速 / 本練習ペース最速 / 1km最速ラップ / 最長距離）の歴代トップ3を抽出"""
    if not insights:
        return {"top_10k": [], "top_quality": [], "top_laps": [], "top_long": []}

    # 1. ⏱️ 10km実走タイム 歴代トップ3 (距離 9.5km 〜 11.5km のランを10km換算タイムで比較)
    ten_k_candidates = []
    for act in insights:
        dist = float(act.get("distance_km", 0))
        p_sec = float(act.get("pace_sec", 0))
        if 9.5 <= dist <= 11.5 and p_sec > 0:
            est_10k_sec = p_sec * 10.0
            ten_k_candidates.append({
                "id": act["id"],
                "date": act["date"],
                "sort_val": est_10k_sec,
                "main_val": seconds_to_time_str(int(round(est_10k_sec))),
                "sub_val": f"{act['pace_str']}/km ({dist}km)",
                "hr_val": f"HR {act.get('avg_hr', '--')}bpm",
                "badge": (act.get("analysis") or {}).get("workout_structure", {}).get("badge", "🏃 10km走"),
            })
    ten_k_candidates.sort(key=lambda x: x["sort_val"])
    top_10k = ten_k_candidates[:3]

    # 2. ⚡ 本練習区間（Quality Zone: 3kmアップ除外）平均ペース 歴代トップ3 (本練習区間 3.0km 以上)
    quality_candidates = []
    for act in insights:
        qs = act.get("quality_split") or _extract_post_warmup_summary(act)
        main_km = float(qs.get("main_km", 0))
        main_p_sec = float(qs.get("main_pace_sec", 0))
        if main_km >= 3.0 and main_p_sec > 0:
            quality_candidates.append({
                "id": act["id"],
                "date": act["date"],
                "sort_val": main_p_sec,
                "main_val": f"{qs['main_pace_str']}/km",
                "sub_val": f"本練習 {main_km}km (全体 {act['distance_km']}km)",
                "hr_val": f"本練習HR {qs.get('main_hr', act.get('avg_hr', '--'))}bpm",
                "badge": (act.get("analysis") or {}).get("workout_structure", {}).get("badge", "⚡ ポイント走"),
            })
    quality_candidates.sort(key=lambda x: x["sort_val"])
    top_quality = quality_candidates[:3]

    # 3. 🚀 1km最速ラップ（ベストラップ）歴代トップ3 (距離 0.8km 以上のフル1kmラップから日別ベスト)
    lap_candidates = []
    for act in insights:
        laps = (act.get("distance_series") or {}).get("laps") or []
        full_laps = [l for l in laps if float(l.get("distance_km", 0)) >= 0.8 and float(l.get("pace_sec", 0)) > 0]
        if full_laps:
            best_l = min(full_laps, key=lambda x: float(x.get("pace_sec", 9999)))
            lap_candidates.append({
                "id": act["id"],
                "date": act["date"],
                "sort_val": float(best_l["pace_sec"]),
                "main_val": f"{best_l['pace_str']}/km",
                "sub_val": f"Lap {best_l['lap_index']} ({act['distance_km']}km走)",
                "hr_val": f"HR {best_l.get('avg_hr', '--')}bpm",
                "badge": best_l.get("role_tag", "🔥 疾走"),
            })
    lap_candidates.sort(key=lambda x: x["sort_val"])
    top_laps = lap_candidates[:3]

    # 4. 🏃 最長走破距離 歴代トップ3
    long_candidates = []
    for act in insights:
        dist = float(act.get("distance_km", 0))
        long_candidates.append({
            "id": act["id"],
            "date": act["date"],
            "sort_val": -dist,
            "main_val": f"{dist} km",
            "sub_val": f"{act['duration_str']} ({act['pace_str']}/km)",
            "hr_val": f"HR {act.get('avg_hr', '--')}bpm",
            "badge": (act.get("analysis") or {}).get("workout_structure", {}).get("badge", "🐢 ロング走"),
        })
    long_candidates.sort(key=lambda x: x["sort_val"])
    top_long = long_candidates[:3]

    return {
        "top_10k": top_10k,
        "top_quality": top_quality,
        "top_laps": top_laps,
        "top_long": top_long,
    }


def compute_training_roadmap(df: pd.DataFrame) -> Dict[str, Any]:
    """docs/TRAINING_PLAN_2026.md の6週間計画と実際の走行ログを照合し、現在週のアクションと全体進捗を返す"""
    run_dates = set(df["date_str"].unique()) if not df.empty else set()
    run_dist_map = df.groupby("date_str")["distance_km"].sum().to_dict() if not df.empty else {}
    date_to_id = {row["date_str"]: int(i) for i, row in df.iterrows()} if not df.empty else {}

    today = date.today()
    latest_act_date = df["datetime"].max().date() if not df.empty else today
    ref_date = max(today, latest_act_date)

    weeks_plan = [
        {
            "week_num": 1,
            "title": "Week 1: スピード刺激注入 ＆ 遠征アクティブレスト①",
            "period": "10/26 (月) 〜 11/01 (日)",
            "start": "2026-10-26",
            "end": "2026-11-01",
            "planned_km": 14.5,
            "theme": "8kmビルドアップ完遂 ＋ 遠征前ジョグ ＋ 週末遠征アクティブレスト",
            "days": [
                {"date": "2026-10-26", "label": "10/26(月)", "type": "point", "menu": "🔥 8km ビルドアップ走 (3kmアップ+4km加速+1kmダウン)", "target": "Lap7 4:58/km達成"},
                {"date": "2026-10-27", "label": "10/27(火)", "type": "rest", "menu": "完全休養（超回復・温冷ケア）", "target": "疲労抜き"},
                {"date": "2026-10-28", "label": "10/28(水)", "type": "rest", "menu": "完全休養（那覇雨予報60%・与論フェリー手配）", "target": "休養"},
                {"date": "2026-10-29", "label": "10/29(木)", "type": "easy", "menu": "🌱 6〜7km 有酸素イージージョグ (3kmアップ+Zone 2)", "target": "130〜145 bpm"},
                {"date": "2026-10-30", "label": "10/30(金)〜11/01(日)", "type": "kanto", "menu": "✈️ 遠征滞在（ラン完全オフ・積極的休養）", "target": "リフレッシュ"},
            ],
        },
        {
            "week_num": 2,
            "title": "Week 2: LT閾値強化 ＆ 平日LSD ＆ 遠征アクティブレスト②",
            "period": "11/02 (月) 〜 11/08 (日)",
            "start": "2026-11-02",
            "end": "2026-11-08",
            "planned_km": 24.8,
            "theme": "祝日LT走でヨロン目標ペース攻略 ＋ 木曜平日LSD(15〜18km)で有酸素土台スタック",
            "days": [
                {"date": "2026-11-03", "label": "11/03(火・祝)", "type": "point", "menu": "🔥 8.32km LTテンポ巡航走 ＋ 流し2本", "target": "5:28/km・HR171達成"},
                {"date": "2026-11-05", "label": "11/05(木)", "type": "long", "menu": "🌟 平日夕方 長距離LSD (15〜18km)", "target": "Zone 2 有酸素土台"},
                {"date": "2026-11-06", "label": "11/06(金)〜11/08(日)", "type": "kanto", "menu": "✈️ 遠征滞在（ラン完全オフ・積極的休養）", "target": "完全オフ超回復"},
            ],
        },
        {
            "week_num": 3,
            "title": "Week 3: 🔥 実戦スピード＆Mペース強化週（1kmインターバル ＆ 16〜18km実戦走）",
            "period": "11/09 (月) 〜 11/15 (日)",
            "start": "2026-11-09",
            "end": "2026-11-15",
            "planned_km": 32.5,
            "theme": "1kmインターバルでVO2max覚醒 ＆ フル本番巡航ペース（6:00〜6:15/km）完全定着＋補給テスト",
            "days": [
                {"date": "2026-11-10", "label": "11/10(火)", "type": "point", "menu": "🔥 1km交代走 × 3本 (1km 4:55〜5:05/km ⇄ 1kmつなぎジョグ)", "target": "VO2max覚醒・乳酸クリアランス向上"},
                {"date": "2026-11-12", "label": "11/12(木)", "type": "easy", "menu": "🌱 5〜6km 有酸素イージージョグ (Zone 2) ＋ 流し2本", "target": "つなぎ回復"},
                {"date": "2026-11-15", "label": "11/15(日)", "type": "long", "menu": "🌟 16〜18km Mペース持続走 (3kmアップ 6:45〜7:00 + 11〜13km 6:00〜6:15/km + ラスト2kmフリー 5:50〜6:00/km)", "target": "フル本番巡航力＆補給検証"},
            ],
        },
        {
            "week_num": 4,
            "title": "Week 4: 右膝保護 ＆ サブ2巡航(5:38/km)・サブ4.5巡航(6:20/km)定着",
            "period": "11/16 (月) 〜 11/22 (日)",
            "start": "2026-11-16",
            "end": "2026-11-22",
            "planned_km": 21.0,
            "theme": "13kmの膝違和感ラインを超えず、木曜6km刺激＋週末の超回復で本番週へ",
            "days": [
                {"date": "2026-11-16", "label": "11/16(月)", "type": "long", "menu": "🌟【完了】15.01km Mペース持続走 (4〜14km 5:58/km)", "target": "Mペース定着"},
                {"date": "2026-11-18", "label": "11/18(水)", "type": "rest", "menu": "🛀【完了】完全休養 (雨天・右膝ケア)", "target": "72時間超回復"},
                {"date": "2026-11-19", "label": "11/19(木)", "type": "point", "menu": "⚡【完了】6.02km ビルドアップ走 (5:28/km・Lap5 4:40/km / 膝ケア切り上げ)", "target": "HR167/Max185"},
                {"date": "2026-11-22", "label": "11/22(日)", "type": "rest", "menu": "🛀【完了】完全休養 (予定変更・86時間超回復へ)", "target": "膝回復優先"},
            ],
        },
        {
            "week_num": 5,
            "title": "Week 5: 🏁 ヨロンマラソン（ハーフ本番・サブ2 [1:59:59] 奪取！）",
            "period": "11/23 (月) 〜 11/29 (日)",
            "start": "2026-11-23",
            "end": "2026-11-29",
            "planned_km": 36.1,
            "theme": "祝日の10kmリハーサル完遂！火・木の雨予報を休養でかわし、水曜5kmジョグ＋中3日ピーキングで与論島へ！",
            "days": [
                {"date": "2026-11-23", "label": "11/23(月・祝)", "type": "point", "menu": "🔥【完了】10.01km サブ2ドレスリハーサル走 (5:32/km・4〜9km 5:27/km・ラスト4:52/km)", "target": "HR165/Max181"},
                {"date": "2026-11-24", "label": "11/24(火)", "type": "rest", "menu": "🛀 完全休養（雷雨・強風予報回避）", "target": "48時間超回復"},
                {"date": "2026-11-25", "label": "11/25(水)", "type": "easy", "menu": "🌱 5km サブ4.5リズム確認ジョグ (6:20〜6:35/km) ＋ 流し2本", "target": "最終調整"},
                {"date": "2026-11-26", "label": "11/26(木)", "type": "rest", "menu": "🛀 原則・完全休養（雨予報70%回避・中3日ピーキング）", "target": "疲労抜去"},
                {"date": "2026-11-28", "label": "11/28(土)", "type": "kanto", "menu": "🚢 那覇 ➔ 与論島フェリー移動（07:00発）", "target": "移動・前日休養"},
                {"date": "2026-11-29", "label": "11/29(日)", "type": "race", "menu": "🏁 【決戦】ヨロンマラソン ハーフ (21.0975km)", "target": "1:59:59 (5:41/km)"},
            ],
        },
        {
            "week_num": 6,
            "title": "Week 6: 🩹 治療・回復フェーズ移行（NAHA欠場判断）",
            "period": "11/30 (月) 〜 12/06 (日)",
            "start": "2026-11-30",
            "end": "2026-12-06",
            "planned_km": 0.0,
            "theme": "鎖骨骨折（保存療法）の治療を最優先とし、安全判断でNAHAマラソンを欠場して完全休養へ移行",
            "days": [
                {"date": "2026-12-02", "label": "12/02(水)", "type": "rest", "menu": "🩹 鎖骨骨折・保存療法開始（完全休養）", "target": "安静・固定"},
                {"date": "2026-12-06", "label": "12/06(日)", "type": "rest", "menu": "🛌 NAHAマラソン欠場（治療専念）", "target": "回復優先"},
            ],
        },
        {
            "week_num": 7,
            "title": "🩹 回復フェーズ（鎖骨保存療法・完全休養週）",
            "period": "12/07 (月) 〜 12/13 (日)",
            "start": "2026-12-07",
            "end": "2026-12-13",
            "planned_km": 0.0,
            "theme": "骨癒合と万全復帰を最優先。ランは完全オフとし、睡眠・タンパク質＆カルシウム補給・安静を徹底",
            "days": [
                {"date": "2026-12-09", "label": "12/09(水)", "type": "rest", "menu": "🏥 経過確認・保存療法継続（完全休養）", "target": "骨癒合優先"},
                {"date": "2026-12-11", "label": "12/11(金)", "type": "rest", "menu": "🛌 完全休養・栄養＆睡眠リカバリー", "target": "安静継続"},
                {"date": "2026-12-13", "label": "12/13(日)", "type": "rest", "menu": "🛌 完全休養・コンディショニング", "target": "安静継続"},
            ],
        },
        {
            "week_num": 8,
            "title": "🩹 回復フェーズ（安静継続 ＆ 軽負荷検討期）",
            "period": "12/14 (月) 〜 12/20 (日)",
            "start": "2026-12-14",
            "end": "2026-12-20",
            "planned_km": 0.0,
            "theme": "着地衝撃は厳禁。医師許可の範囲内でのみ低負荷バイク等の有酸素維持を検討し、1月中旬〜末のジョグ復帰へ備える",
            "days": [
                {"date": "2026-12-15", "label": "12/15(火)", "type": "rest", "menu": "🛌 完全休養（または医師許可時のみ低負荷バイク）", "target": "衝撃ゼロ"},
                {"date": "2026-12-18", "label": "12/18(金)", "type": "rest", "menu": "🛌 完全休養・栄養＆睡眠管理", "target": "回復優先"},
                {"date": "2026-12-20", "label": "12/20(日)", "type": "rest", "menu": "🛌 完全休養（復帰フェーズ準備）", "target": "回復優先"},
            ],
        },
    ]

    current_week_idx = 0
    for idx, w in enumerate(weeks_plan):
        s_dt = datetime.strptime(w["start"], "%Y-%m-%d").date()
        e_dt = datetime.strptime(w["end"], "%Y-%m-%d").date()
        if s_dt <= ref_date <= e_dt:
            current_week_idx = idx
            break
        elif ref_date > e_dt:
            current_week_idx = idx

    for idx, w in enumerate(weeks_plan):
        w["is_current"] = (idx == current_week_idx)
        w["is_past"] = (idx < current_week_idx)

        # 期間内の全実走距離・回数を集計
        s_str = w["start"]
        e_str = w["end"]
        week_actual_km = 0.0
        week_runs = 0
        for r_date, r_km in run_dist_map.items():
            if s_str <= r_date <= e_str:
                week_actual_km += float(r_km)
                week_runs += 1
        w["actual_km"] = round(week_actual_km, 2)
        w["actual_runs"] = week_runs
        planned_km = float(w.get("planned_km", 20.0))
        w["achievement_pct"] = round((week_actual_km / planned_km) * 100.0, 0) if planned_km > 0 else 0
        w["progress_bar_pct"] = min(100, int(w["achievement_pct"]))

        for d in w["days"]:
            d_str = d["date"]
            d_dt = datetime.strptime(d_str, "%Y-%m-%d").date()
            if d_str in run_dates:
                d["status"] = "done"
                d["actual_km"] = round(float(run_dist_map[d_str]), 2)
                d["activity_id"] = date_to_id.get(d_str)
            elif d_dt == ref_date:
                d["status"] = "today"
                d["actual_km"] = 0.0
                d["activity_id"] = None
            elif d_dt < ref_date:
                d["status"] = "past"
                d["actual_km"] = 0.0
                d["activity_id"] = None
            else:
                d["status"] = "upcoming"
                d["actual_km"] = 0.0
                d["activity_id"] = None

    return {
        "current_week": weeks_plan[current_week_idx],
        "all_weeks": weeks_plan,
    }


def prepare_full_analytics(
    df: pd.DataFrame,
    fit_dict: Optional[Dict[str, Any]] = None,
    data_dir: Optional[Path] = None,
) -> Dict[str, Any]:
    """サイト描画に必要な全分析データをまとめる"""
    hr_params = get_hr_params(data_dir=data_dir, df=df)
    vo2max_data = get_vo2max_summary(data_dir=data_dir)
    overview = compute_overview_stats(df)
    monthly = compute_monthly_stats(df)
    insights = calculate_activity_insights(df, fit_dict, hr_params=hr_params, data_dir=data_dir)
    personal_records = compute_personal_records(df)

    # VDOT & トレーニングゾーン分析
    vdot_data = compute_vdot_analytics(df)
    race_predictions = compute_race_predictions(df, vdot_data["current_vdot"])
    sub50_progress = compute_sub50_progress(df, insights, vdot_data["current_vdot"])
    sub50_forecast = compute_sub50_forecast(df, vdot_data["current_vdot"])
    sub50_progress["forecast"] = sub50_forecast

    # トレーニング負荷 (CTL / ATL / TSB) ＆ 80/20 心拍強度配分
    training_load = compute_training_load(df, hr_params=hr_params)
    zone_distribution = compute_zone_distribution(df, fit_dict=fit_dict, hr_params=hr_params)

    # ギア（シューズ）走行距離
    gear_stats = compute_gear_stats(df)

    weekly_workload = compute_weekly_workload(df)
    form_evolution = compute_form_evolution(df)
    calendar_heatmap = compute_calendar_heatmap(df)
    rolling_volume = compute_rolling_volume(df, window_days=30)

    # グラフ用データ系列の抽出
    chart_dates = [row["date_str"] for _, row in df.iterrows()]
    chart_distances = [round(float(row["distance_km"]), 2) for _, row in df.iterrows()]
    chart_paces = [round(float(row["avg_pace_sec"] / 60.0), 2) for _, row in df.iterrows()]  # 分単位
    chart_pace_labels = [row["pace_str"] for _, row in df.iterrows()]
    chart_hrs = [int(row["avg_hr"]) for _, row in df.iterrows()]
    chart_max_hrs = [int(row["max_hr"]) for _, row in df.iterrows()]
    chart_cadences = [int(row["avg_cadence"]) for _, row in df.iterrows()]
    chart_strides = [round(float(row["stride_length_m"]), 2) for _, row in df.iterrows()]

    # 有酸素効率 (AEI: スピード対心肺機能スコア = 速度km/h / 心拍数 * 100)
    chart_aeis = []
    for _, row in df.iterrows():
        p_sec = row["avg_pace_sec"]
        hr = row["avg_hr"]
        if p_sec > 0 and hr > 0:
            sp = 3600.0 / p_sec
            val = round(float((sp / hr) * 100.0), 2)
        else:
            val = 0.0
        chart_aeis.append(val)

    # ⚡ 本練習区間（Quality Zone: LSDは全区間、ポイント走は3kmアップ除外）のデータ系列
    chart_quality_paces = []
    chart_quality_hrs = []
    chart_quality_aeis = []
    for i, (_, row) in enumerate(df.iterrows()):
        act = insights[i] if i < len(insights) else {}
        split = _extract_post_warmup_summary(act)
        if act:
            act["quality_split"] = split
        if split["has_split"]:
            q_p_sec = split["main_pace_sec"]
            q_hr = split["main_hr"]
        else:
            q_p_sec = row["avg_pace_sec"]
            q_hr = row["avg_hr"]
        q_p_min = round(float(q_p_sec / 60.0), 2) if q_p_sec > 0 else 0.0
        q_aei = round(float((3600.0 / q_p_sec / q_hr) * 100.0), 2) if (q_p_sec > 0 and q_hr > 0) else 0.0
        chart_quality_paces.append(q_p_min)
        chart_quality_hrs.append(q_hr)
        chart_quality_aeis.append(q_aei)

    # 5走ローリング移動平均
    aei_series = pd.Series(chart_aeis)
    aei_rolling = [round(float(v), 2) for v in aei_series.rolling(window=5, min_periods=1).mean().tolist()]
    q_aei_series = pd.Series(chart_quality_aeis)
    quality_aei_rolling = [round(float(v), 2) for v in q_aei_series.rolling(window=5, min_periods=1).mean().tolist()]

    # AEI サマリー統計
    valid_aeis = [v for v in chart_aeis if v > 0]
    initial_5_avg = round(float(pd.Series(valid_aeis[:5]).mean()), 2) if len(valid_aeis) >= 5 else (valid_aeis[0] if valid_aeis else 0.0)
    recent_5_avg = round(float(pd.Series(valid_aeis[-5:]).mean()), 2) if len(valid_aeis) >= 5 else (valid_aeis[-1] if valid_aeis else 0.0)
    growth_pct = round(((recent_5_avg - initial_5_avg) / initial_5_avg) * 100.0, 1) if initial_5_avg > 0 else 0.0
    latest_aei = valid_aeis[-1] if valid_aeis else 0.0
    max_aei = max(valid_aeis) if valid_aeis else 0.0

    aei_stats = {
        "latest": latest_aei,
        "max": max_aei,
        "initial_5_avg": initial_5_avg,
        "recent_5_avg": recent_5_avg,
        "growth_pct": growth_pct,
    }

    # ペース vs 心拍数 散布図データ
    scatter_hr_pace = [
        {"x": round(float(row["avg_pace_sec"] / 60.0), 2), "y": int(row["avg_hr"]), "date": row["date_str"], "dist": float(row["distance_km"])}
        for _, row in df.iterrows()
    ]

    # 最新ラン（降順なので末尾）および「3kmアップ vs 3km以降本練習」サマリー
    latest_insight = insights[-1] if insights else None
    latest_quality_split = _extract_post_warmup_summary(latest_insight)
    three_pillars = compute_three_pillars(df, insights, vdot_data["current_vdot"], sub50_progress)
    training_roadmap = compute_training_roadmap(df)
    hall_of_fame = compute_hall_of_fame(df, insights)

    # アクティビティ履歴は新しい順（降順）で表示
    reversed_insights = list(reversed(insights))

    return {
        "overview": overview,
        "monthly": monthly,
        "insights": insights,
        "reversed_insights": reversed_insights,
        "latest_insight": latest_insight,
        "latest_quality_split": latest_quality_split,
        "three_pillars": three_pillars,
        "training_roadmap": training_roadmap,
        "hall_of_fame": hall_of_fame,
        "personal_records": personal_records,
        "vdot_data": vdot_data,
        "race_predictions": race_predictions,
        "sub50_progress": sub50_progress,
        "sub50_forecast": sub50_forecast,
        "training_load": training_load,
        "zone_distribution": zone_distribution,
        "gear_stats": gear_stats,
        "weekly_workload": weekly_workload,
        "form_evolution": form_evolution,
        "calendar_heatmap": calendar_heatmap,
        "rolling_volume": rolling_volume,
        "hr_params": hr_params,
        "vo2max_data": vo2max_data,
        "aei_stats": aei_stats,
        "chart_data": {
            "dates": chart_dates,
            "distances": chart_distances,
            "paces_min": chart_paces,
            "pace_labels": chart_pace_labels,
            "avg_hrs": chart_hrs,
            "max_hrs": chart_max_hrs,
            "cadences": chart_cadences,
            "strides": chart_strides,
            "aeis": chart_aeis,
            "aei_rolling": aei_rolling,
            "aei_stats": aei_stats,
            "quality_paces_min": chart_quality_paces,
            "quality_hrs": chart_quality_hrs,
            "quality_aeis": chart_quality_aeis,
            "quality_aei_rolling": quality_aei_rolling,
            "scatter_hr_pace": scatter_hr_pace,
            "monthly_labels": [m["month"] for m in monthly],
            "monthly_distances": [m["distance_km"] for m in monthly],
            "monthly_runs": [m["runs"] for m in monthly],
        },
    }

