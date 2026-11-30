from datetime import date, datetime
from typing import Dict, Any, List
import pandas as pd


# 42日間のマスタープラン定義 (2026-10-26 〜 2026-12-06)
RAW_SCHEDULE_PLAN = [
    # --- Week 1 (10/26〜11/01) ---
    {
        "date": "2026-10-26",
        "category": "point",
        "menu": "8km ビルドアップ走",
        "detail": "3kmアップ ➔ 4km加速 (5:32→4:58/km) ➔ 1kmダウン",
        "target_pace": "5:30 ➔ 4:58/km",
        "target_hr": "HR 160 ➔ 186 bpm",
        "purpose": "スピード刺激注入。Lap7でサブ50（5:00/km）を突破するキレを確認",
        "location": "那覇",
    },
    {
        "date": "2026-10-27",
        "category": "rest",
        "menu": "完全休養",
        "detail": "超回復・温冷交代浴・下肢ストレッチ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "ビルドアップ走の筋疲労抜き",
        "location": "那覇",
    },
    {
        "date": "2026-10-28",
        "category": "swim",
        "menu": "完全休養 / リカバリースイム",
        "detail": "ジムプール 1,150m (アップ150m ＋ クロール20往復1,000m)",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "着地衝撃ゼロで肩甲骨・体幹・股関節をほぐすアクティブリフレッシュ",
        "location": "那覇",
    },
    {
        "date": "2026-10-29",
        "category": "point",
        "menu": "8.32km LTテンポ巡航走 ＋ 流し2本",
        "detail": "3kmアップ ➔ 5km LT巡航 (5:37/km) ➔ ラスト流し100m×2本 (最速3:20/km)",
        "target_pace": "5:25〜5:35/km",
        "target_hr": "心拍上限 172 bpm キャップ",
        "purpose": "心拍キャップ制の遵守。乳酸クリアランス向上＆フォームのバネ改善",
        "location": "那覇",
    },
    {
        "date": "2026-10-30",
        "category": "kanto",
        "menu": "遠征・移動（完全アクティブレスト）",
        "detail": "ラン完全オフ・日常歩行のみ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "ラン完全オフ。移動と日常歩行で心筋・毛細血管のリモデリング",
        "location": "遠征先",
    },
    {
        "date": "2026-10-31",
        "category": "kanto",
        "menu": "遠征滞在（完全アクティブレスト）",
        "detail": "ラン完全オフ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "積極的休養・リフレッシュ",
        "location": "遠征先",
    },
    {
        "date": "2026-11-01",
        "category": "kanto",
        "menu": "遠征滞在（完全アクティブレスト）",
        "detail": "ラン完全オフ・入浴ストレッチ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "積極的休養・リフレッシュ",
        "location": "遠征先",
    },

    # --- Week 2 (11/02〜11/08) ---
    {
        "date": "2026-11-02",
        "category": "kanto",
        "menu": "移動日（完全アクティブレスト）",
        "detail": "移動・完全休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "移動疲れを残さず、翌日からの練習に備える",
        "location": "移動日",
    },
    {
        "date": "2026-11-03",
        "category": "point",
        "menu": "8.32km LTテンポ巡航走 ＋ 流し2本",
        "detail": "3kmアップ ➔ 5km LT巡航 (5:28/km) ➔ ラスト流し100m×2本 (最速3:32/km)",
        "target_pace": "5:25〜5:35/km",
        "target_hr": "心拍上限 172 bpm キャップ",
        "purpose": "4日休養明け。心拍171bpmでキロ9秒短縮し、ヨロンサブ2目標を完全手懐け",
        "location": "那覇",
    },
    {
        "date": "2026-11-04",
        "category": "rest",
        "menu": "完全休養 または リカバリースイム",
        "detail": "プール 1,000m 前後（任意）",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "LT走の疲労抜き＆翌日の長距離LSDに向けた脚の温存",
        "location": "那覇",
    },
    {
        "date": "2026-11-05",
        "category": "long",
        "menu": "【完了】21.22km 本格LSD（平均心拍145bpm Zone2死守＆ラスト3:55/km 👑）",
        "detail": "2時間41分走破 ➔ 雨上がりの公園周回で終始Zone 2徹底制御 ➔ ラスト220mスプリント3:55/km",
        "target_pace": "7:15〜7:45/km",
        "target_hr": "心拍 138〜148 bpm (Zone 2)",
        "purpose": "ハーフ完走距離を達成。有酸素エンジン・毛細血管拡張と時間耐久を完全クリア",
        "location": "那覇",
    },
    {
        "date": "2026-11-06",
        "category": "kanto",
        "menu": "遠征・移動（完全アクティブレスト）",
        "detail": "ラン完全オフ・日常歩行のみ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "LSDの疲労を超回復へ導く完全オフ",
        "location": "遠征先",
    },
    {
        "date": "2026-11-07",
        "category": "kanto",
        "menu": "遠征滞在（完全アクティブレスト）",
        "detail": "ラン完全オフ・休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "リフレッシュ・完全休養",
        "location": "遠征先",
    },
    {
        "date": "2026-11-08",
        "category": "kanto",
        "menu": "移動日（完全アクティブレスト）",
        "detail": "移動・完全休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "翌週の最重要強化週に向けてエネルギーを完全充填",
        "location": "移動日",
    },

    # --- Week 3 (11/09〜11/15) 🔥 最重要強化週（移動宿泊なし） ---
    {
        "date": "2026-11-09",
        "category": "rest",
        "menu": "完全休養",
        "detail": "ストレッチ・睡眠",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "最重要週の立ち上げ準備",
        "location": "那覇",
    },
    {
        "date": "2026-11-10",
        "category": "point",
        "menu": "【完了】🔥 1km交代走×3本（疾走 4:38 ➔ 4:29 ➔ 4:20/km 圧倒的爆発力！👑）",
        "detail": "3kmアップ (6:00➔5:40➔5:35) ➔ 1km疾走(4:38/4:29/4:20) ⇄ つなぎ(5:48/5:50/5:39) ➔ 10km全体53:25 (5:20/km) HR167",
        "target_pace": "疾走 4:55〜5:05/km / つなぎ 6:30〜7:00/km",
        "target_hr": "疾走時 HR 175〜182 bpm / つなぎ時 HR 145〜155 bpm",
        "purpose": "想定4:55を大幅粉砕し最速4:20/km！動的目標【レベルA：絶好調】を達成し、ヨロンサブ1:55＆10km48〜49分台が完全視野へ！",
        "location": "那覇",
    },
    {
        "date": "2026-11-11",
        "category": "rest",
        "menu": "完全休養 または リカバリースイム",
        "detail": "プール 800〜1,000m（任意）",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "交代走で使った速筋と心肺の完全超回復",
        "location": "那覇",
    },
    {
        "date": "2026-11-12",
        "category": "easy",
        "menu": "有酸素イージージョグ 5〜6km ＋ 流し2本",
        "detail": "夕方出走 ➔ 6:30〜7:00/km ➔ 流し100m×2本",
        "target_pace": "6:30〜7:00/km",
        "target_hr": "心拍 130〜142 bpm (Zone 1〜2)",
        "purpose": "日曜の実戦Mペース走に向けた脚のほぐし・疲労抜き",
        "location": "那覇",
    },
    {
        "date": "2026-11-13",
        "category": "kanto",
        "menu": "移動日（完全アクティブレスト）",
        "detail": "東京日帰り出社・ラン完全オフ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "移動のみ。脚を使わず温存",
        "location": "移動日",
    },
    {
        "date": "2026-11-14",
        "category": "rest",
        "menu": "完全休養",
        "detail": "炭水化物・水分補給、早め就寝",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "翌日の実戦Mペース走に向けたグリコーゲン満タン化",
        "location": "那覇",
    },
    {
        "date": "2026-11-15",
        "category": "rest",
        "menu": "完全休養（脚の張り・違和感ケアのため翌日へ延期）",
        "detail": "湯船で温めて血流促進・無理せず回復優先",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "脚の違和感・張りを抜いて故障リスクをゼロにする勇気ある延期",
        "location": "那覇",
    },

    # --- Week 4 (11/16〜11/22) テーパリング開始 ---
    {
        "date": "2026-11-16",
        "category": "long",
        "menu": "【完了】15.01km Mペース持続走（4〜14km平均 5:58/km・15km安全切り上げ）",
        "detail": "3kmアップ (6:18/km) ➔ 11km Mペース巡航 (5:58/km・HR163) ➔ ラスト1km流し (5:13/km)",
        "target_pace": "6:00〜6:05/km",
        "target_hr": "150〜156 bpm (実測163bpm)",
        "purpose": "11km連続で5:58/kmのMペースを安定巡航。13kmでの右膝上違和感を見て15kmで賢明に切り上げ",
        "location": "那覇",
    },
    {
        "date": "2026-11-17",
        "category": "rest",
        "menu": "完全休養（超回復＆雨天休養）",
        "detail": "Mペース走の筋損傷修復・右膝上アイシング",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "超回復・雨天休養",
        "location": "那覇",
    },
    {
        "date": "2026-11-18",
        "category": "rest",
        "menu": "完全休養（雨天＆右膝上ケア）",
        "detail": "夜間の雨天・北風強風予報と右膝の回復を優先し完全休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "月曜15km走から72時間の完全回復を確保し、木曜のサブ2巡航ペース走へ万全の脚を作る",
        "location": "那覇",
    },
    {
        "date": "2026-11-19",
        "category": "point",
        "menu": "【完了】6.02km ビルドアップ走（5:28/km・HR167・膝ケア切り上げ）",
        "detail": "6:06→5:42→5:38→5:14→4:40/km（HR180・Max185）→5:26/km。右膝違和感を見て6.02kmで安全切り上げ",
        "target_pace": "6:20 ➔ 5:35〜5:40/km",
        "target_hr": "実測 167 / Max 185 bpm",
        "purpose": "短時間で4:40/kmのスピード刺激を入れつつ、右膝上の違和感悪化を防ぐため6kmで賢明に切り上げ",
        "location": "那覇",
    },
    {
        "date": "2026-11-20",
        "category": "kanto",
        "menu": "遠征・移動（完全アクティブレスト）",
        "detail": "ラン完全オフ・日常歩行のみ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "完全休養（48時間超回復）",
        "location": "遠征先",
    },
    {
        "date": "2026-11-21",
        "category": "kanto",
        "menu": "移動日（完全アクティブレスト）",
        "detail": "移動・完全休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "移動・休養（48時間超回復完了）",
        "location": "移動日",
    },
    {
        "date": "2026-11-22",
        "category": "rest",
        "menu": "完全休養（予定変更・超回復延長）",
        "detail": "前日までの48時間オフに加え、右膝の回復と体調調整を優先してランオフ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "木曜6km走から約86時間の完全回復を確保し、翌祝日のドレスリハーサル走へ繋ぐ",
        "location": "那覇",
    },

    # --- Week 5 (11/23〜11/29) 🏁 ヨロンマラソン本番週 ---
    {
        "date": "2026-11-23",
        "category": "point",
        "menu": "【完了】🔥 10.01km サブ2ドレスリハーサル走（5:32/km・4〜9km 5:27/km）",
        "detail": "1〜3km 5:54/km（HR154） ➔ 4〜9km 5:27/km（HR168） ➔ 10km目 4:52/km（HR177/Max181）。右膝無傷で完遂",
        "target_pace": "6:20 ➔ 5:35〜5:40/km",
        "target_hr": "実測 165 / Max 181 bpm",
        "purpose": "目標ペースを上回る5:27/km巡航をHR168で押し切り、ヨロンサブ2への仕上がりを完全証明",
        "location": "那覇",
    },
    {
        "date": "2026-11-24",
        "category": "rest",
        "menu": "完全休養（雷雨・強風予報回避 ＆ 超回復）",
        "detail": "降水確率60〜70%・雷＆北風強風予報のため休養優先。前日10km走の疲労抜き",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "テーパリング期の雨風リスク回避・深部疲労の抜去",
        "location": "那覇",
    },
    {
        "date": "2026-11-25",
        "category": "easy",
        "menu": "【完了】🏊‍♂️ プールリカバリー 合計約750m（着地衝撃ゼロ調整）",
        "detail": "アップ3種目各50m ➔ クロール500m ➔ クールダウン約100m。ランは休養して疲労抜きに専念",
        "target_pace": "リカバリー強度",
        "target_hr": "Zone 1〜2",
        "purpose": "23日10km走で刺激は完了済み。着地衝撃ゼロのゆったり水泳で血流促進・最終調整を完了",
        "location": "那覇",
    },
    {
        "date": "2026-11-26",
        "category": "rest",
        "menu": "【完了】完全休養（雨予報90%回避・中3日ピーキング）",
        "detail": "雨天回避のため完全休養で疲労抜きを徹底",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "レース直前の悪天候リスクを避け、疲労を完全に抜いてヨロン本番へ臨む",
        "location": "那覇",
    },
    {
        "date": "2026-11-27",
        "category": "rest",
        "menu": "【完了】完全休養（荷造り・水分＆電解質・カーボチャージ）",
        "detail": "睡眠・荷造り優先 ➔ 水分・電解質補給＆カーボチャージ",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "エネルギー蓄積・移動に向けた完全超回復",
        "location": "那覇",
    },
    {
        "date": "2026-11-28",
        "category": "rest",
        "menu": "【完了】前日完全休養（悪天候による移動変更・自宅滞在）",
        "detail": "荒天による往路欠航のため自宅宿泊。熟睡・カーボローディング・水分補給・早朝出発準備を完了",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "決戦前日に慣れた環境で熟睡・糖質満タンに仕上げて翌朝出発へ",
        "location": "那覇",
    },
    {
        "date": "2026-11-29",
        "category": "race",
        "menu": "👑【完了・サブ2完全達成！】ヨロンマラソン ハーフ (公式 1:58:02)",
        "detail": "21.37km / 公式 1:58:02（Garmin 1:58:00・平均 5:31/km・HR 178/192・+193m / Lap21 5:02 ➔ ラスト4:39/km）",
        "target_pace": "実績 5:31/km (目標 5:41)",
        "target_hr": "実績 178 / Max 192 bpm",
        "purpose": "早朝移動・強風・+193m激坂をネガティブスプリット（後半EF上昇 -0.70%）で完全制圧！VO2max 52.0到達",
        "location": "与論島",
    },

    # --- Week 6 (11/30〜12/06) 👑 NAHAマラソン本番週 ---
    {
        "date": "2026-11-30",
        "category": "rest",
        "menu": "【完了】🚢 移動日・完全休養（帰還＆リカバリー）",
        "detail": "帰還・着圧ケア・アイシング・水分＆タンパク質補給・完全休養",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "ヨロン全力激走（平均HR178・下り216m）の筋肉ダメージ修復",
        "location": "移動➔那覇",
    },
    {
        "date": "2026-12-01",
        "category": "rest",
        "menu": "完全休養（深部疲労抜き・温冷交代浴）",
        "detail": "睡眠8時間・タンパク質＆糖質補給・前もも＆ふくらはぎ筋膜リリース",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "フル本番に向けた超回復（下り216mの筋ダメージ修復最優先）",
        "location": "那覇",
    },
    {
        "date": "2026-12-02",
        "category": "rest",
        "menu": "原則・完全休養（※張りゼロ時のみ 3km超スロージョグ可）",
        "detail": "少しでも張り・筋肉痛が残っていれば走らず休養または軽いプール歩行のみ",
        "target_pace": "6:30〜7:00/km (任意)",
        "target_hr": "心拍 < 135 bpm (Zone 1)",
        "purpose": "ハーフの疲労抜け確認（無理せず回復最優先）",
        "location": "那覇",
    },
    {
        "date": "2026-12-03",
        "category": "rest",
        "menu": "完全休養 ＆ カーボチャージ開始",
        "detail": "高炭水化物・低脂質の食事へシフト（体重1kgあたり7〜10g目安）＋水分補給",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "肝臓・筋肉のグリコーゲン満タン蓄積（30kmの壁対策）",
        "location": "那覇",
    },
    {
        "date": "2026-12-04",
        "category": "easy",
        "menu": "2〜3km 超イージージョグ ＋ 流し1本（※疲労残存時は完全休養）",
        "detail": "晴時々曇（27℃/22℃）。脚が完全に軽ければ夕方ごく軽く血流促進のみ（張りがあれば休養）",
        "target_pace": "6:30〜6:45/km (流し 1本)",
        "target_hr": "Zone 1〜2",
        "purpose": "最終調整。連戦疲労の回復を最優先し、違和感があれば休養",
        "location": "那覇",
    },
    {
        "date": "2026-12-05",
        "category": "rest",
        "menu": "完全休養・前日受付・最終カーボローディング",
        "detail": "前日受付・ゼッケン装着・水分＆電解質補給・早め就寝（晴時々曇 27℃/22℃）",
        "target_pace": "-",
        "target_hr": "-",
        "purpose": "フルマラソン決戦準備・暑熱レースに向けた水分チャージ",
        "location": "那覇",
    },
    {
        "date": "2026-12-06",
        "category": "race",
        "menu": "👑【決戦】NAHAマラソン フル (42.195km / 最高27℃暑熱戦)",
        "detail": "固定目標：4:29:59【サブ4.5達成！】晴時々曇 27℃/22〜23℃予報・毎エイド給水＆かけ水徹底",
        "target_pace": "6:23/km (巡航 6:18〜6:23)",
        "target_hr": "心拍 150〜156 bpm キャップ厳守",
        "purpose": "0〜3kmを6:40〜6:45/kmで抑え、4km以降を心拍156bpm以下（6:18〜6:23/km）＋暑熱給水徹底でサブ4.5完全達成！",
        "location": "那覇",
    },
]


def prepare_full_schedule(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Activities.csv の実走ログと照合し、42日間の進捗と実績をマッピングした全スケジュールを返す"""
    # 日付ごとのアクティビティ集計
    act_map = {}
    if not df.empty:
        for i, row in df.iterrows():
            d_str = row["日付"][:10]
            # ランニングのサマリー（activity_id を付与）
            act_map[d_str] = {
                "activity_id": int(i),
                "distance_km": row["距離"],
                "duration_str": row["タイム"],
                "pace_str": row["平均ペース"],
                "avg_hr": int(row["平均心拍数"]) if pd.notnull(row["平均心拍数"]) else None,
                "max_hr": int(row["最大心拍数"]) if pd.notnull(row["最大心拍数"]) else None,
                "shoe": row.get("シューズ") if pd.notnull(row.get("シューズ")) else "",
            }

    today_str = date.today().strftime("%Y-%m-%d")
    latest_run_str = df["日付"].max()[:10] if not df.empty else today_str
    # 基準日は本日または最新走日
    current_ref_str = max(today_str, latest_run_str)

    weekdays_jp = ["月", "火", "水", "木", "金", "土", "日"]

    schedule = []
    for item in RAW_SCHEDULE_PLAN:
        d_str = item["date"]
        d_obj = datetime.strptime(d_str, "%Y-%m-%d").date()
        w_jp = weekdays_jp[d_obj.weekday()]

        has_run = d_str in act_map
        actual = act_map.get(d_str)

        # ステータス判定
        if d_str == current_ref_str:
            status = "today"
            status_badge = "📍 本日"
            badge_color = "bg-indigo-500/20 text-indigo-300 border-indigo-500/40"
        elif d_str < current_ref_str:
            status = "done"
            status_badge = "✅ 完了"
            badge_color = "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
        else:
            status = "upcoming"
            if item["category"] == "race":
                status_badge = "🏁 決戦"
                badge_color = "bg-rose-500/20 text-rose-300 border-rose-500/40"
            elif item["category"] == "kanto":
                status_badge = "✈️ 遠征"
                badge_color = "bg-slate-800 text-slate-400 border-slate-700"
            elif item["category"] in ["point", "long"]:
                status_badge = "🔥 ポイント"
                badge_color = "bg-amber-500/20 text-amber-300 border-amber-500/30"
            elif item["category"] == "swim":
                status_badge = "🏊 スイム"
                badge_color = "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
            else:
                status_badge = "🌱 予定"
                badge_color = "bg-slate-800 text-slate-300 border-slate-700"

        # カテゴリ表示用
        cat_badge = {
            "point": ("🔥 ポイント走", "text-amber-400"),
            "long": ("🌟 ロングLSD", "text-emerald-400"),
            "easy": ("🌱 ジョグ・調整", "text-sky-400"),
            "rest": ("🛌 完全休養", "text-slate-400"),
            "swim": ("🏊 水泳・アクティブ", "text-cyan-400"),
            "kanto": ("✈️ 遠征・移動", "text-purple-400"),
            "race": ("🏁 レース本番", "text-rose-400"),
        }.get(item["category"], ("その他", "text-slate-400"))

        entry = {
            "date": d_str,
            "date_display": f"{d_obj.month}/{d_obj.day} ({w_jp})",
            "weekday": w_jp,
            "is_weekend": w_jp in ["土", "日"],
            "status": status,
            "status_badge": status_badge,
            "badge_color": badge_color,
            "category": item["category"],
            "category_label": cat_badge[0],
            "category_color": cat_badge[1],
            "menu": item["menu"],
            "detail": item["detail"],
            "target_pace": item["target_pace"],
            "target_hr": item["target_hr"],
            "purpose": item["purpose"],
            "location": item["location"],
            "has_run": has_run,
            "actual": actual,
        }
        schedule.append(entry)

    return schedule
