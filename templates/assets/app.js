// Running Analytics & AI Coach - Client Application Logic
const {
  activities,
  chartData,
  overview,
  weeklyWorkload,
  formEvolution,
  calendarHeatmap,
  rollingVolume,
  monthlyStats,
  vdotData,
  sub50Progress,
  sub50Forecast,
  trainingLoad,
  zoneDistribution,
  gearStats,
  vo2maxData,
} = window.RUNNING_DATA || {};

    // アクティビティ選択描画
    function renderActivity(activityId) {
      const act = activities.find(a => a.id === activityId) || activities[activities.length - 1];
      const container = document.getElementById('insight-container');

      const ev = act.evaluation || {};
      const an = act.analysis || {};
      const rec = act.recommendation || {};

      // バッジHTML
      const badgesHtml = (ev.badges || []).map(b => `
        <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-200">
          <span class="mr-1.5">${b.icon}</span> ${b.name}
        </span>
      `).join('');

      // 前回比HTML
      let prevDiffHtml = '';
      if (ev.prev_diff) {
        const p = ev.prev_diff;
        prevDiffHtml = `
          <div class="mt-2 text-xs flex flex-wrap items-center gap-2 text-slate-400">
            <span class="text-slate-500">前回 (${p.date}) 比:</span>
            <span class="font-medium ${p.pace_improved ? 'text-emerald-400' : 'text-rose-400'}">
              ペース: ${p.pace_diff_str}
            </span>
            <span class="text-slate-600">•</span>
            <span class="font-medium ${p.hr_diff <= 0 ? 'text-emerald-400' : 'text-amber-400'}">
              心拍: ${p.hr_diff_str}
            </span>
          </div>
        `;
      }

      // 評価ハイライトHTML
      const evalHighlightsHtml = (ev.highlights || []).map(h => `
        <li class="flex items-start text-xs sm:text-sm text-slate-300">
          <span class="text-emerald-400 mr-2 flex-shrink-0">✓</span>
          <span>${h}</span>
        </li>
      `).join('');

      // ワークアウト構造・走りの意図HTML
      const ws = an.workout_structure || {
        type: '通常走',
        badge: '🏃 通常走',
        badge_color: 'bg-slate-800 text-slate-300 border-slate-700',
        summary_title: '【通常走】全体巡航',
        summary_desc: '全体を通して一定のペースを維持して走行しました。',
        phases: [],
        is_interval: false
      };

      let phasesTimelineHtml = '';
      if (ws.phases && ws.phases.length > 0) {
        phasesTimelineHtml = `
          <div class="space-y-2 pt-1">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span>⏱️</span>
              <span>セッション構成・フェーズ別実績</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${ws.phases.map((p, idx) => `
                <div class="bg-slate-900/90 border border-slate-800/80 rounded-xl p-3 space-y-1.5 shadow-inner">
                  <div class="flex items-center justify-between">
                    <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black border ${p.badge_color}">
                      ${p.tag || 'フェーズ'}
                    </span>
                    <span class="text-[11px] text-slate-400 font-mono font-medium">${p.distance_km} km</span>
                  </div>
                  <div class="text-xs font-bold text-white tracking-tight">
                    ${p.name}
                  </div>
                  <div class="flex items-baseline justify-between pt-0.5">
                    <div>
                      <span class="text-base font-black text-white font-mono tracking-tight">${p.pace_str}</span>
                      <span class="text-[10px] text-slate-400">/km</span>
                    </div>
                    <div class="text-right">
                      <span class="text-xs font-bold text-rose-400 font-mono">${p.avg_hr}</span>
                      <span class="text-[9px] text-slate-500">bpm</span>
                    </div>
                  </div>
                  <p class="text-[11px] text-slate-300 leading-snug pt-0.5">${p.desc.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')}</p>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      let windSprintsHtml = '';
      const sprintSets = (ws.wind_sprints && (ws.wind_sprints.sprint_sets || ws.wind_sprints.items)) ? (ws.wind_sprints.sprint_sets || ws.wind_sprints.items) : [];
      if (ws.wind_sprints && sprintSets.length > 0) {
        windSprintsHtml = `
          <div class="space-y-2.5 pt-2 border-t border-slate-800/80">
            <div class="flex items-center justify-between">
              <div class="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>⚡️</span>
                <span>${ws.wind_sprints.title || 'ウィンドスプリント（流し）秒単位解析'}</span>
              </div>
              <span class="text-[10px] text-slate-400 font-mono">Garmin 高解像度レコード解析</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
              ${sprintSets.map((sp) => `
                <div class="bg-slate-950/80 border border-slate-800/90 rounded-xl p-3 space-y-2 shadow-inner">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white">${sp.set}</span>
                    <span class="text-[9px] px-1.5 py-0.5 rounded border ${sp.badge_color || 'bg-slate-800 text-slate-300 border-slate-700'}">${sp.badge || sp.tag || ''}</span>
                  </div>
                  <div class="flex items-baseline justify-between border-b border-slate-800/60 pb-1.5">
                    <div>
                      <span class="text-lg font-black text-rose-400 tracking-tight">${sp.avg_pace}</span>
                      <span class="text-[10px] text-slate-400">/km</span>
                    </div>
                    <div class="text-right">
                      <span class="text-xs font-bold text-white">${sp.distance_m}m</span>
                      <span class="text-[10px] text-slate-400">(${sp.duration_sec}秒)</span>
                    </div>
                  </div>
                  <div class="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300 pt-0.5">
                    <div>
                      <span class="text-slate-500 block text-[9px]">最高速度</span>
                      <strong class="text-white">${sp.max_speed_kmh}km/h</strong> <span class="text-slate-400">(${sp.max_pace}/k)</span>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[9px]">最高ピッチ</span>
                      <strong class="text-amber-300">${sp.max_cadence}</strong> <span class="text-slate-400">spm</span>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[9px]">心拍数</span>
                      <strong class="text-rose-300">${sp.avg_hr}</strong> <span class="text-slate-400">/ max ${sp.max_hr}</span>
                    </div>
                    <div>
                      <span class="text-slate-500 block text-[9px]">推定歩幅</span>
                      <strong class="text-emerald-300">${sp.est_stride_m}m</strong>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
            ${ws.wind_sprints.biomechanics_summary ? `
              <p class="text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-500/20 rounded-xl p-2.5 leading-relaxed font-sans">
                💡 <strong>バイオメカニクス解析:</strong> ${ws.wind_sprints.biomechanics_summary}
              </p>
            ` : ''}
          </div>
        `;
      }

      const workoutBreakdownHtml = `
        <div class="bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/40 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-md">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div class="space-y-1">
              <div class="flex items-center space-x-2">
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold border ${ws.badge_color}">${ws.badge}</span>
                <span class="text-[11px] text-slate-400 font-medium">🤖 AI コーチング＆セッション解析</span>
              </div>
              <h4 class="text-base sm:text-lg font-black text-white tracking-tight">${ws.summary_title}</h4>
            </div>
          </div>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${ws.summary_desc.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')}</p>
          ${phasesTimelineHtml}
          ${windSprintsHtml}
        </div>
      `;

      // ラップスプリットHTML
      const qs = act.quality_split || {};
      const laps = (act.distance_series && act.distance_series.laps) ? act.distance_series.laps : [];
      let lapsHtml = '';
      if (laps.length > 0) {
        const paceSecs = laps.map(l => l.pace_sec).filter(p => p > 0);
        const minPace = Math.min(...paceSecs);
        const maxPace = Math.max(...paceSecs);

        lapsHtml = `
          <div class="bg-slate-900/40 border border-slate-800/70 rounded-2xl p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-bold text-slate-300 flex items-center space-x-1.5">
                <span>⏱️</span>
                <span>1km ごとのラップスプリット詳細（${qs.has_split ? '1〜3kmアップ ➔ 4km以降本練習' : '全区間単一巡航'}）</span>
              </span>
              <span class="text-slate-400 text-[11px] font-mono">全 ${laps.length} ラップ</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="text-slate-400 border-b border-slate-800/80 text-[11px]">
                    <th class="py-2.5 px-3">ラップ</th>
                    <th class="py-2.5 px-3">区間の役割</th>
                    <th class="py-2.5 px-3">距離</th>
                    <th class="py-2.5 px-3">ペース</th>
                    <th class="py-2.5 px-3">タイム</th>
                    <th class="py-2.5 px-3">平均心拍</th>
                    <th class="py-2.5 px-3">高低差</th>
                    <th class="py-2.5 px-3 min-w-[100px]">相対ペース</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/40 text-slate-300">
                  ${laps.map(l => {
                    const isFastest = (l.pace_sec === minPace);
                    const isWarmupLap = (qs.has_split && l.lap_index <= 3);
                    const barWidth = maxPace > minPace ? Math.max(20, 100 - ((l.pace_sec - minPace) / (maxPace - minPace)) * 60) : 80;
                    const barColor = isFastest ? 'bg-emerald-400' : (isWarmupLap ? 'bg-slate-500' : 'bg-indigo-400');
                    const roleBadge = l.role_badge || 'bg-slate-800 text-slate-400 border-slate-700';
                    const roleTag = l.role_tag || '-';
                    return `
                      <tr class="hover:bg-slate-800/30 transition ${isWarmupLap ? 'opacity-85 bg-slate-950/30' : ''}">
                        <td class="py-2.5 px-3 font-semibold text-white whitespace-nowrap font-mono">
                          Lap ${l.lap_index}
                          ${isWarmupLap ? '<span class="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700 ml-1">🌱 アップ</span>' : ''}
                        </td>
                        <td class="py-2.5 px-3 whitespace-nowrap">
                          <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${roleBadge}">
                            ${roleTag}
                          </span>
                        </td>
                        <td class="py-2.5 px-3 text-slate-400 whitespace-nowrap">${l.distance_km} km</td>
                        <td class="py-2.5 px-3 font-mono font-bold whitespace-nowrap ${isFastest ? 'text-emerald-400' : 'text-slate-200'}">
                          ${l.pace_str} /km ${isFastest ? '<span class="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300 ml-1">最速</span>' : ''}
                        </td>
                        <td class="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">${l.time_str}</td>
                        <td class="py-2.5 px-3 text-rose-400 font-medium whitespace-nowrap">${l.avg_hr ? l.avg_hr + ' bpm' : '--'}</td>
                        <td class="py-2.5 px-3 text-slate-400 text-[11px] whitespace-nowrap">+${l.ascent}m / -${l.descent}m</td>
                        <td class="py-2.5 px-3">
                          <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div class="${barColor} h-full rounded-full transition-all duration-300" style="width: ${barWidth}%;"></div>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // 1〜3kmアップ vs 3km以降本練習 分割サマリーHTML
      let qualitySplitHtml = '';
      if (qs && qs.has_split) {
        qualitySplitHtml = `
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
            <div class="sm:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex items-center justify-between">
              <div>
                <span class="text-[10px] text-slate-400 font-bold block">🌱 1〜3km ウォームアップ (${qs.warmup_km}km)</span>
                <div class="text-lg font-black text-slate-200 font-mono mt-0.5">${qs.warmup_pace_str}<span class="text-xs font-normal text-slate-400 ml-0.5">/km</span></div>
              </div>
              <div class="text-right font-mono">
                <span class="text-[10px] text-slate-500 font-sans block">導入心拍</span>
                <span class="text-sm font-bold text-slate-300">${qs.warmup_hr} bpm</span>
              </div>
            </div>
            <div class="sm:col-span-7 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 border border-emerald-500/40 rounded-2xl p-3 flex items-center justify-between shadow-inner">
              <div>
                <span class="text-[10px] text-emerald-300 font-black block">⚡ 3km以降 本練習区間 (${qs.main_km}km 巡航)</span>
                <div class="text-xl font-black text-emerald-400 font-mono mt-0.5">${qs.main_pace_str}<span class="text-xs font-normal text-slate-300 ml-0.5">/km</span></div>
              </div>
              <div class="text-right font-mono space-y-0.5">
                <span class="text-[11px] text-slate-300 block">本練習心拍: <strong class="text-rose-300">${qs.main_hr} bpm</strong></span>
                <span class="text-[10px] text-amber-300 block">最速 Lap${qs.fastest_lap_idx}: <strong>${qs.fastest_lap_str}/km</strong>${qs.cooldown_km > 0 ? ` ｜ ダウン${qs.cooldown_km}k` : ''}</span>
              </div>
            </div>
          </div>
        `;
      } else if (qs) {
        qualitySplitHtml = `
          <div class="bg-emerald-950/25 border border-emerald-500/30 rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span class="text-emerald-300 font-bold font-sans">🐢 ${qs.session_type_label || '単一有酸素ワークアウト'}（3kmアップ分離なし・全行程 ${act.distance_km}km が本練習）</span>
            <span class="text-slate-300">最速 Lap${qs.fastest_lap_idx || 1}: <strong class="text-emerald-400">${qs.fastest_lap_str || act.max_pace_str}/km</strong></span>
          </div>
        `;
      }

      // 心拍ゾーンメーターの位置計算 (120bpm〜HRmaxの範囲を0%〜100%にマッピング)
      const hrParams = (window.RUNNING_DATA && window.RUNNING_DATA.hrParams) || null;
      const hrMin = 120;
      const effectiveHrMax = hrParams?.hr_max || 196;
      const avgHrPct = Math.max(0, Math.min(100, ((act.avg_hr - hrMin) / (effectiveHrMax - hrMin)) * 100));
      const maxHrPct = Math.max(0, Math.min(100, ((act.max_hr - hrMin) / (effectiveHrMax - hrMin)) * 100));

      container.innerHTML = `
        <!-- 基本指標クイックバー -->
        <div class="glass-card p-4 sm:p-5 rounded-3xl space-y-3.5 shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-mono font-bold">${act.date} ${act.time_of_day}</span>
              <span class="text-xs px-3 py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-medium">${act.title}</span>
              <span class="text-xs px-3 py-1 rounded-xl ${act.hr_zone.bg_color} font-bold">${act.hr_zone.name} (${act.hr_zone.intensity})</span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs px-3 py-1 rounded-full border font-bold ${ws.badge_color}">${ws.badge}</span>
              <span class="text-xs px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-bold">${ev.split_badge}</span>
              ${ev.target_status ? `<span class="text-xs px-3 py-1 rounded-full border ${ev.target_status.badge_color} font-bold">🎯 ${ev.target_status.label}</span>` : ''}
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800/80">
            <div>
              <span class="text-[11px] text-slate-400 font-medium block">走破距離</span>
              <span class="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-tight">${act.distance_km}</span>
              <span class="text-xs text-slate-400 font-mono">km (${act.duration_str})</span>
            </div>
            <div>
              <span class="text-[11px] text-slate-400 font-medium block">全区間平均 / 最高ペース</span>
              <span class="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">${act.pace_str}</span>
              <span class="text-xs text-slate-400 font-mono">/ ${act.max_pace_str}</span>
            </div>
            <div>
              <span class="text-[11px] text-slate-400 font-medium block">平均 / 最大心拍</span>
              <span class="text-2xl sm:text-3xl font-black text-rose-400 font-mono tracking-tight">${act.avg_hr}</span>
              <span class="text-xs text-slate-400 font-mono">/ ${act.max_hr} bpm</span>
            </div>
            <div>
              <span class="text-[11px] text-slate-400 font-medium block">${act.running_cadence && Math.abs(act.running_cadence - act.cadence) >= 5 ? '実走ピッチ / 歩幅' : 'ピッチ / 歩幅'}</span>
              <span class="text-2xl sm:text-3xl font-black text-teal-400 font-mono tracking-tight">${act.running_cadence && Math.abs(act.running_cadence - act.cadence) >= 5 ? act.running_cadence : act.cadence}</span>
              <span class="text-xs text-slate-400 font-mono">spm (${act.running_cadence && Math.abs(act.running_cadence - act.cadence) >= 5 ? '全体' + act.cadence + ' / ' : ''}${act.stride}m)</span>
            </div>
          </div>

          ${qualitySplitHtml}
        </div>

        <!-- ======================================================== -->
        <!-- メイン: 左右2カラム分析 (左: グラフ・ラップ / 右: AIコーチ診断) -->
        <!-- ======================================================== -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          <!-- 左カラム (lg:col-span-7): グラフ・心拍メーター・構成・ラップ -->
          <div class="lg:col-span-7 space-y-6">

            <!-- 1. 走行データ精密チャート (タブ切替: 距離別時系列 ⇄ 速度×心拍ドリフト散布図) -->
            <div class="glass-card rounded-3xl p-4 sm:p-5 space-y-3 shadow-xl">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div class="inline-flex flex-wrap bg-slate-950/90 border border-slate-800 rounded-xl p-1 gap-1">
                  <button type="button" id="act-chart-tab-series" onclick="switchActivityChartTab('series')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 bg-emerald-500 text-white shadow">
                    <span>📈</span>
                    <span>距離別時系列 (0〜${act.distance_km}km)</span>
                  </button>
                  <button type="button" id="act-chart-tab-elev" onclick="switchActivityChartTab('elev')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 text-slate-400 hover:text-white">
                    <span>⛰️</span>
                    <span>標高 × 速度カラー</span>
                  </button>
                  <button type="button" id="act-chart-tab-scatter" onclick="switchActivityChartTab('scatter')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 text-slate-400 hover:text-white">
                    <span>🔬</span>
                    <span>速度 × 心拍ドリフト散布図</span>
                  </button>
                </div>

                <!-- 時系列タブ用コントロール (ピッチ重ね表示ON/OFF) -->
                <div id="act-chart-controls-series" class="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                  <span class="inline-flex items-center"><span class="w-2 h-2 rounded-full bg-rose-500 mr-1"></span>心拍</span>
                  <span class="inline-flex items-center"><span class="w-2 h-2 rounded-full bg-emerald-400 mr-1"></span>速度</span>
                  <span class="inline-flex items-center"><span class="w-2 h-2 rounded-full bg-purple-400 mr-1"></span>標高</span>
                  <button type="button" id="btn-toggle-cadence" onclick="toggleUnifiedCadence()" class="ml-1 px-2 py-0.5 rounded-lg border transition font-sans font-bold text-[10px] ${showCadenceOnUnified ? 'bg-teal-500/20 text-teal-300 border-teal-500/40' : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'}">
                    👟 ピッチ重ね表示: ${showCadenceOnUnified ? 'ON' : 'OFF'}
                  </button>
                </div>

                <!-- 標高×速度カラータブ用凡例 -->
                <div id="elevSpeedLegend" class="hidden flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400"></div>

                <!-- 散布図タブ用統計バッジ -->
                <div id="speedHrStats" class="hidden flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400"></div>
              </div>

              <!-- Panel A: 距離別時系列折れ線グラフ -->
              <div id="act-chart-panel-series" class="space-y-2">
                <div class="w-full h-72 sm:h-80 relative bg-slate-950/60 rounded-2xl p-2 border border-slate-800/60 shadow-inner">
                  <canvas id="unifiedMetricChart"></canvas>
                </div>
                <div class="text-[10px] text-slate-500 flex flex-wrap justify-between gap-1 font-mono px-1">
                  <span>※薄紫色の背景面はコース標高プロファイル（右上のボタンでピッチspmも重ね表示可能）</span>
                  <span>${act.distance_series && act.distance_series.has_fit ? '🟢 Garmin FIT 実測ログ' : '推定値'}</span>
                </div>
              </div>

              <!-- Panel B: 標高プロファイル × 速度カラー -->
              <div id="act-chart-panel-elev" class="space-y-2 hidden">
                <div onclick="openActivityElevSpeedModal()" title="クリックして拡大表示"
                  class="group w-full h-72 sm:h-80 relative bg-slate-950/60 rounded-2xl p-2 border border-slate-800/60 hover:border-emerald-500/50 shadow-inner cursor-pointer transition">
                  <canvas id="elevSpeedChart"></canvas>
                  <span class="pointer-events-none absolute top-2.5 right-3 px-2 py-0.5 rounded-md bg-slate-950/80 border border-slate-700/80 text-[10px] font-bold text-slate-300 group-hover:text-emerald-300 group-hover:border-emerald-500/50 transition">
                    🔍 クリックで拡大
                  </span>
                </div>
                <div class="text-[10px] text-slate-500 flex flex-wrap justify-between gap-1 font-mono px-1">
                  <span>※標高プロファイルの輪郭と塗りつぶし色で、その地点の走行速度（ペース）を表現（クリックで拡大）</span>
                  <span><span class="text-blue-400 font-bold">■ 遅い</span> ➔ <span class="text-green-400 font-bold">■ 中間</span> ➔ <span class="text-red-400 font-bold">■ 速い</span></span>
                </div>
              </div>

              <!-- Panel C: 速度 × 心拍数 散布図 -->
              <div id="act-chart-panel-scatter" class="space-y-2 hidden">
                <div class="w-full h-72 sm:h-80 relative bg-slate-950/60 rounded-2xl p-2 border border-slate-800/60 shadow-inner">
                  <canvas id="speedHrScatterChart"></canvas>
                </div>
                <div class="text-[10px] text-slate-500 flex flex-wrap justify-between gap-1 font-mono px-1">
                  <span>※点の色 = 走行の進行度（<span style="color:#38bdf8;">序盤</span> → <span style="color:#f43f5e;">終盤</span>）。同じ速度で終盤の点が上にずれるほど心拍ドリフト大</span>
                  <span>◆ = ラップ平均 / 破線 = 回帰直線</span>
                </div>
              </div>
            </div>

            <!-- 2. 心拍ゾーン負荷メーター (推定運動強度分布) -->
            <div class="glass-card rounded-3xl p-4 space-y-2.5 shadow-xl">
              <div class="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
                <span class="font-bold text-slate-200 flex items-center space-x-1.5">
                  <span>🫀</span>
                  <span>心拍ゾーン負荷メーター (運動強度分布)</span>
                </span>
                <div class="space-x-3 text-[11px] font-mono">
                  <span class="text-emerald-400 font-bold">● 平均: ${act.avg_hr} bpm</span>
                  <span class="text-rose-400 font-bold">▲ 最大: ${act.max_hr} bpm</span>
                </div>
              </div>

              <!-- Color Gauge Bar -->
              <div class="relative pt-4 pb-2">
                <div class="relative w-full h-3 rounded-full overflow-hidden flex bg-slate-800 shadow-inner">
                  <div class="h-full bg-emerald-500 w-[20%]" title="Zone 1: 回復 (${hrParams?.zones?.zone1?.bpm_label || '<126 bpm'})"></div>
                  <div class="h-full bg-blue-500 w-[25%]" title="Zone 2: 基礎有酸素 (${hrParams?.zones?.zone2?.bpm_label || '127-146 bpm'})"></div>
                  <div class="h-full bg-amber-500 w-[25%]" title="Zone 3: テンポ (${hrParams?.zones?.zone3?.bpm_label || '147-165 bpm'})"></div>
                  <div class="h-full bg-orange-500 w-[18%]" title="Zone 4: 乳酸閾値 (${hrParams?.zones?.zone4?.bpm_label || '166-179 bpm'})"></div>
                  <div class="h-full bg-rose-600 w-[12%]" title="Zone 5: VO2max (${hrParams?.zones?.zone5?.bpm_label || '180 bpm+'})"></div>
                </div>

                <!-- Average HR Pin -->
                <div class="absolute top-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none transition-all duration-300" style="left: ${avgHrPct}%;">
                  <span class="text-[9px] font-mono font-bold text-white bg-emerald-600 px-1 rounded shadow">平均 ${act.avg_hr}</span>
                  <div class="w-0.5 h-3 bg-white shadow"></div>
                </div>

                <!-- Max HR Pin -->
                <div class="absolute bottom-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none transition-all duration-300" style="left: ${maxHrPct}%;">
                  <div class="w-0.5 h-3 bg-rose-400 shadow"></div>
                  <span class="text-[9px] font-mono font-bold text-white bg-rose-600 px-1 rounded shadow">最大 ${act.max_hr}</span>
                </div>
              </div>

              <div class="flex justify-between text-[10px] text-slate-500 font-mono pt-1">
                <span>Z1: 回復 (${hrParams?.zones?.zone1?.bpm_label || '<126'})</span>
                <span>Z2: 基礎 (${hrParams?.zones?.zone2?.bpm_label || '127-149'})</span>
                <span>Z3: テンポ (${hrParams?.zones?.zone3?.bpm_label || '149-169'})</span>
                <span>Z4: 閾値 (${hrParams?.zones?.zone4?.bpm_label || '169-182'})</span>
                <span>Z5: 無酸素 (${hrParams?.zones?.zone5?.bpm_label || '182+'})</span>
              </div>
            </div>

            <!-- 3. トレーニング構成 & 走りの意図 -->
            ${workoutBreakdownHtml}

          </div>

          <!-- 右カラム (lg:col-span-5): AIコーチ診断 & 次回への処方箋 -->
          <div class="lg:col-span-5 space-y-4">

            <!-- 1. 総合総括カード (Overall Verdict) -->
            ${ev.overall_verdict ? `
              <div class="glass-card rounded-3xl p-4 sm:p-5 space-y-3 shadow-xl relative overflow-hidden">
                <div class="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <div class="flex items-center space-x-2">
                    <span class="text-base">🤖</span>
                    <span class="text-xs font-black uppercase tracking-wider" style="color: var(--theme-primary);">AIコーチ 総合総括</span>
                  </div>
                  ${ev.target_gap_str ? `<span class="text-[11px] font-mono text-slate-300 font-bold">10k差: ${ev.target_gap_str}</span>` : ''}
                </div>
                <p class="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">${ev.overall_verdict.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>')}</p>
              </div>
            ` : ''}

            <!-- 2. 有酸素デカップリング & 心拍ドリフト診断 (重複解消) -->
            <div class="glass-card rounded-3xl p-4 sm:p-5 space-y-2.5 shadow-xl">
              <div class="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <span class="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
                  <span>🫀</span>
                  <span>有酸素デカップリング (Pw:Hr) ＆ ドリフト</span>
                </span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-black font-mono border ${ev.decoupling_badge || 'bg-slate-800 text-slate-400 border-slate-700'}">
                  ${ev.decoupling_pct !== undefined ? (ev.decoupling_pct >= 0 ? '+' : '') + ev.decoupling_pct + '%' : '--'}
                </span>
              </div>
              <p class="text-xs text-slate-300 leading-relaxed">${ev.decoupling_desc || an.drift_text}</p>
            </div>

            <!-- 3. ▲ 課題・留意点 VS ◎ 収穫・強み -->
            <div class="space-y-3">
              <!-- ▲ 課題・ボトルネック・ケア留意点 -->
              <div class="bg-slate-950/60 border border-rose-500/25 rounded-2xl p-4 space-y-2.5 shadow-sm">
                <div class="flex items-center justify-between border-b border-rose-500/20 pb-2">
                  <div class="flex items-center space-x-1.5">
                    <span class="text-sm">⚠️</span>
                    <h5 class="text-xs font-bold text-rose-400 tracking-tight">▲ 課題・ボトルネック・ケア留意点</h5>
                  </div>
                  <span class="text-[9px] text-rose-400 font-bold px-2 py-0.5 rounded bg-rose-500/10">重点テーマ</span>
                </div>
                <ul class="space-y-2 text-xs text-slate-300">
                  ${(ev.critical_bottlenecks || []).map(p => `
                    <li class="flex items-start bg-slate-900/60 p-2.5 rounded-xl border border-rose-500/10 leading-relaxed">
                      <span class="text-rose-400 mr-2 flex-shrink-0 mt-0.5 font-bold">▲</span>
                      <span>${p.replace(/\*\*(.*?)\*\*/g, '<strong class="text-rose-200 font-semibold">$1</strong>')}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>

              <!-- ◎ 客観的な収穫・強み -->
              <div class="bg-slate-950/60 border border-slate-800/90 rounded-2xl p-4 space-y-2.5 shadow-sm">
                <div class="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div class="flex items-center space-x-1.5">
                    <span class="text-sm" style="color: var(--theme-primary);">✓</span>
                    <h5 class="text-xs font-bold text-slate-200 tracking-tight">◎ 客観的な収穫・強み</h5>
                  </div>
                  <span class="text-[9px] text-slate-400 font-bold px-2 py-0.5 rounded bg-slate-800">実証済み</span>
                </div>
                <ul class="space-y-2 text-xs text-slate-300">
                  ${(ev.strong_points || []).map(p => `
                    <li class="flex items-start bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                      <span class="mr-2 flex-shrink-0 mt-0.5 font-bold" style="color: var(--theme-primary);">✓</span>
                      <span>${p.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            </div>

            <!-- 4. 🎯 次回への処方箋 (フォーカス ＆ おすすめメニュー・リカバリー統合カード) -->
            <div class="glass-card rounded-3xl p-4 sm:p-5 space-y-3 border border-amber-500/25 shadow-xl">
              <div class="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <div class="flex items-center space-x-1.5">
                  <span class="text-base">🎯</span>
                  <span class="text-xs font-black text-white tracking-tight">次回への処方箋 ＆ リカバリー指針</span>
                </div>
                <span class="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-bold">回復: ${rec.recovery_hours}</span>
              </div>

              ${ev.actionable_focus ? `
                <div class="bg-amber-950/25 border border-amber-500/30 rounded-xl p-3 space-y-1">
                  <span class="text-[10px] font-black text-amber-300 uppercase tracking-wider block">🔥 次回フォーカス</span>
                  <p class="text-xs text-slate-200 font-medium leading-relaxed">${ev.actionable_focus.replace(/【(.*?)】/g, '<strong class="text-amber-300 font-bold">【$1】</strong>')}</p>
                </div>
              ` : ''}

              <div class="bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 space-y-1">
                <span class="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">🔜 推奨メニュー: ${rec.menu_title}</span>
                <p class="text-[11px] text-slate-300 leading-relaxed">${rec.menu_desc}</p>
              </div>

              <div class="text-[11px] text-slate-400 bg-slate-950/40 px-3 py-2 rounded-xl border border-slate-800/60 leading-relaxed">
                🛌 <strong class="text-slate-300">ケア:</strong> ${rec.recovery_tips}
              </div>
            </div>

            <!-- 前回比較 & バッジ -->
            <div class="pt-1 text-xs border-t border-slate-800/60 space-y-2">
              ${prevDiffHtml}
              ${badgesHtml ? `<div class="flex flex-wrap gap-1.5 pt-1">${badgesHtml}</div>` : ''}
            </div>

          </div>

        </div>

        <!-- 全幅 (12カラム): 1kmごとのラップスプリット詳細表 -->
        ${lapsHtml}
      `;

      // グラフを描画・更新
      updateUnifiedChart(act);
      updateElevSpeedChart(act);
      updateSpeedHrScatter(act);
      if ((currentActivityChartTab === 'scatter' || currentActivityChartTab === 'elev') && typeof window.switchActivityChartTab === 'function') {
        window.switchActivityChartTab(currentActivityChartTab);
      }
    }

    let speedHrScatterChart = null;

    // ★ラン内の速度 × 心拍数 散布図（進行度カラー + ラップ平均 + 回帰直線）
    function updateSpeedHrScatter(act) {
      const ctx = document.getElementById('speedHrScatterChart');
      if (!ctx) return;
      if (speedHrScatterChart) {
        speedHrScatterChart.destroy();
        speedHrScatterChart = null;
      }
      const statsEl = document.getElementById('speedHrStats');
      const series = act.distance_series || {};
      const dists = series.distances || [];
      const speeds = series.speeds_kmh || [];
      const hrs = series.heart_rates || [];
      const paces = series.paces_str || [];
      const totalDist = dists.length ? (dists[dists.length - 1] || act.distance_km) : act.distance_km;

      // 停止・歩き（4km/h未満）や心拍欠損は除外
      const pts = [];
      for (let i = 0; i < speeds.length; i++) {
        const s = Number(speeds[i]);
        const h = Number(hrs[i]);
        if (!(s >= 4 && s <= 30) || !(h >= 60)) continue;
        pts.push({ x: s, y: h, d: Number(dists[i]) || 0, pace: paces[i] || '--:--' });
      }

      if (pts.length < 3) {
        if (statsEl) statsEl.innerHTML = '<span>データ不足</span>';
        return;
      }

      // 進行度カラー (sky-400 → rose-500)
      const lerp = (a, b, t) => Math.round(a + (b - a) * t);
      const colorAt = t => `rgba(${lerp(56, 244, t)}, ${lerp(189, 63, t)}, ${lerp(248, 94, t)}, 0.75)`;
      const pointColors = pts.map(p => colorAt(totalDist > 0 ? Math.min(1, p.d / totalDist) : 0));

      // 線形回帰 & 相関係数
      const n = pts.length;
      const mx = pts.reduce((a, p) => a + p.x, 0) / n;
      const my = pts.reduce((a, p) => a + p.y, 0) / n;
      let sxx = 0, syy = 0, sxy = 0;
      pts.forEach(p => {
        sxx += (p.x - mx) ** 2;
        syy += (p.y - my) ** 2;
        sxy += (p.x - mx) * (p.y - my);
      });
      const slope = sxx > 0 ? sxy / sxx : 0;
      const intercept = my - slope * mx;
      const r = (sxx > 0 && syy > 0) ? sxy / Math.sqrt(sxx * syy) : 0;
      const xs = pts.map(p => p.x);
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const regLine = [
        { x: xMin, y: Math.round((slope * xMin + intercept) * 10) / 10 },
        { x: xMax, y: Math.round((slope * xMax + intercept) * 10) / 10 }
      ];

      // ラップ平均
      const lapPts = ((series.laps) || [])
        .filter(l => l.pace_sec > 0 && l.avg_hr > 0)
        .map(l => ({ x: Math.round((3600 / l.pace_sec) * 100) / 100, y: l.avg_hr, lap: l.lap_index, pace: l.pace_str, dist: l.distance_km }))
        .filter(l => l.x >= 4 && l.x <= 30);

      const paceFromKmh = v => {
        if (!v || v <= 0) return '--:--';
        const sec = Math.round(3600 / v);
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      };

      if (statsEl) {
        const rAbs = Math.abs(r);
        const rLabel = rAbs >= 0.7 ? '強い相関' : rAbs >= 0.4 ? '中程度' : '弱い相関';
        statsEl.innerHTML = `
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">傾き: <b class="text-white">${slope >= 0 ? '+' : ''}${slope.toFixed(1)}</b> bpm / (km/h)</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">r = <b class="text-white">${r.toFixed(2)}</b> (${rLabel})</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700">${n} pts</span>
        `;
      }

      const datasets = [
        {
          label: '計測ポイント',
          data: pts,
          backgroundColor: pointColors,
          borderColor: 'transparent',
          pointRadius: 3.5,
          pointHoverRadius: 6,
          order: 3
        },
        {
          label: '回帰直線',
          type: 'line',
          data: regLine,
          borderColor: 'rgba(250, 204, 21, 0.85)',
          borderDash: [6, 4],
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
          order: 1
        }
      ];
      if (lapPts.length > 0) {
        datasets.push({
          label: 'ラップ平均',
          data: lapPts,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          borderColor: '#0f172a',
          borderWidth: 1.5,
          pointStyle: 'rectRot',
          pointRadius: 6,
          pointHoverRadius: 8,
          order: 0
        });
      }

      speedHrScatterChart = new Chart(ctx, {
        type: 'scatter',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              title: { display: true, text: '走行速度 (km/h)  ※下段: ペース /km', color: '#94a3b8', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: {
                color: '#94a3b8',
                font: { size: 10 },
                callback: v => [`${v}`, paceFromKmh(v)]
              }
            },
            y: {
              title: { display: true, text: '心拍数 (bpm)', color: '#f43f5e', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8', font: { size: 10 } }
            }
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12, usePointStyle: true }
            },
            tooltip: {
              callbacks: {
                label: c => {
                  const p = c.raw;
                  if (c.dataset.label === '計測ポイント') {
                    return `${p.d.toFixed(2)} km地点: ${p.x} km/h (${p.pace}/km) | ${p.y} bpm`;
                  }
                  if (c.dataset.label === 'ラップ平均') {
                    return `Lap ${p.lap} (${p.dist}km): ${p.pace}/km | ${p.y} bpm`;
                  }
                  return `回帰: ${p.x.toFixed(1)} km/h → ${p.y} bpm`;
                }
              }
            }
          }
        }
      });
    }

    let unifiedMetricChart = null;
    let elevSpeedChart = null;
    let showCadenceOnUnified = false;
    let currentActivityChartTab = 'series';

    function updateElevSpeedChart(act) {
      const ctx = document.getElementById('elevSpeedChart');
      if (!ctx) return;
      if (elevSpeedChart) {
        elevSpeedChart.destroy();
        elevSpeedChart = null;
      }
      const series = act.distance_series || {};
      const dists = series.distances || [];
      const alts = series.altitudes || [];
      const speeds = series.speeds_kmh || [];
      const hrs = series.heart_rates || [];
      const pacesStr = series.paces_str || [];
      const legendEl = document.getElementById('elevSpeedLegend');

      if (dists.length < 2 || alts.length < 2) {
        if (legendEl) legendEl.innerHTML = '<span>標高データ不足</span>';
        return;
      }

      // 有効速度から 10%〜90% 分位を算出し、そのランの速度レンジで美しく色分け
      const validSpds = speeds.map(Number).filter((v) => v >= 4 && v <= 30).sort((a, b) => a - b);
      const minSpd = validSpds.length ? validSpds[Math.floor(validSpds.length * 0.1)] : 8.5;
      const maxSpd = validSpds.length ? validSpds[Math.floor(validSpds.length * 0.9)] : 12.5;
      const midSpd = (minSpd + maxSpd) / 2;
      const spanLow = Math.max(0.5, midSpd - minSpd);
      const spanHigh = Math.max(0.5, maxSpd - midSpd);

      const spdToRgba = (s, alpha) => {
        const v = Number(s) || midSpd;
        let rgb;
        if (v <= midSpd) {
          rgb = _lerpColorHex('#1d4ed8', '#22c55e', (v - minSpd) / spanLow);
        } else {
          rgb = _lerpColorHex('#22c55e', '#ef4444', (v - midSpd) / spanHigh);
        }
        return alpha >= 1 ? rgb : rgb.replace('rgb(', 'rgba(').replace(')', `,${alpha})`);
      };

      const fillColors = speeds.map((s) => spdToRgba(s, 0.40));
      const lineColors = speeds.map((s) => spdToRgba(s, 0.96));

      const kmhToPace = (v) => {
        if (!v || v <= 0) return '--:--';
        const sec = Math.round(3600 / v);
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      };

      if (legendEl) {
        legendEl.innerHTML = `
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-blue-400">遅: ${kmhToPace(minSpd)}/km (${minSpd.toFixed(1)}km/h)</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-green-400">中: ${kmhToPace(midSpd)}/km</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-red-400">速: ${kmhToPace(maxSpd)}/km (${maxSpd.toFixed(1)}km/h)</span>
        `;
      }

      const labels = dists.map((d) => `${d} km`);
      const pacesSecAct = speeds.map((s) => (s && Number(s) > 0 ? Math.round(3600 / Number(s)) : null));
      window._currentActElevModalData = {
        title: `⛰️ ${act.date || ''} ${act.title || 'ランニング'} — 標高プロファイル × 速度カラー`,
        legendHtml: `
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-blue-400">遅: ${kmhToPace(minSpd)}/km (${minSpd.toFixed(1)}km/h)</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-green-400">中: ${kmhToPace(midSpd)}/km</span>
          <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-red-400">速: ${kmhToPace(maxSpd)}/km (${maxSpd.toFixed(1)}km/h)</span>
        `,
        dists: dists.map(Number),
        elevs: alts.map((v) => (v != null ? Number(v) : 0)),
        pacesSec: pacesSecAct,
        hrs: hrs.map((v) => (v != null && !isNaN(Number(v)) ? Number(v) : null)),
        colorMapper: (ps, alpha) => {
          const kmh = ps && ps > 0 ? 3600 / ps : midSpd;
          return spdToRgba(kmh, alpha);
        },
      };
      elevSpeedChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: '標高 (m) ※色＝走行速度',
              data: alts,
              borderWidth: 2.6,
              tension: 0.25,
              pointRadius: 0,
              pointHoverRadius: 5,
              pointHoverBackgroundColor: '#ffffff',
              fill: 'origin',
              backgroundColor: (c) => _buildHorizontalColorGradient(c.chart, fillColors),
              segment: {
                borderColor: (c) => lineColors[c.p1DataIndex] || '#34d399',
              },
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            x: {
              grid: { color: 'rgba(255, 255, 255, 0.04)' },
              ticks: { color: '#94a3b8', maxTicksLimit: 9, font: { size: 10 } },
              title: { display: true, text: '走行距離 (km)', color: '#64748b', font: { size: 10 } },
            },
            y: {
              title: { display: true, text: '標高 (m)', color: '#94a3b8', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8', font: { size: 10 }, callback: (v) => v + 'm' },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (items) => (items[0] ? `${items[0].label} 地点` : ''),
                label: (c) => {
                  const i = c.dataIndex;
                  const spd = speeds[i] != null ? `${Number(speeds[i]).toFixed(1)} km/h` : '--';
                  const pace = pacesStr[i] || kmhToPace(speeds[i]);
                  const hr = hrs[i] != null ? `${hrs[i]} bpm` : '--';
                  return [
                    `標高: ${alts[i]} m`,
                    `速度: ${spd} (${pace} /km)`,
                    `心拍: ${hr}`,
                  ];
                },
              },
            },
          },
        },
      });
    }

    window.switchActivityChartTab = function(tab) {
      currentActivityChartTab = tab;
      const btnSeries = document.getElementById('act-chart-tab-series');
      const btnElev = document.getElementById('act-chart-tab-elev');
      const btnScatter = document.getElementById('act-chart-tab-scatter');
      const panelSeries = document.getElementById('act-chart-panel-series');
      const panelElev = document.getElementById('act-chart-panel-elev');
      const panelScatter = document.getElementById('act-chart-panel-scatter');
      const ctrlSeries = document.getElementById('act-chart-controls-series');
      const elevLegend = document.getElementById('elevSpeedLegend');
      const statsScatter = document.getElementById('speedHrStats');

      const activeClass = 'px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 bg-emerald-500 text-white shadow';
      const inactiveClass = 'px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 text-slate-400 hover:text-white';

      [btnSeries, btnElev, btnScatter].forEach((b) => { if (b) b.className = inactiveClass; });
      [panelSeries, panelElev, panelScatter].forEach((p) => { if (p) p.classList.add('hidden'); });
      if (ctrlSeries) ctrlSeries.classList.add('hidden');
      if (elevLegend) { elevLegend.classList.add('hidden'); elevLegend.classList.remove('flex'); }
      if (statsScatter) { statsScatter.classList.add('hidden'); statsScatter.classList.remove('flex'); }

      if (tab === 'scatter') {
        if (btnScatter) btnScatter.className = activeClass;
        if (panelScatter) panelScatter.classList.remove('hidden');
        if (statsScatter) { statsScatter.classList.remove('hidden'); statsScatter.classList.add('flex'); }
        if (speedHrScatterChart) speedHrScatterChart.resize();
      } else if (tab === 'elev') {
        if (btnElev) btnElev.className = activeClass;
        if (panelElev) panelElev.classList.remove('hidden');
        if (elevLegend) { elevLegend.classList.remove('hidden'); elevLegend.classList.add('flex'); }
        if (elevSpeedChart) elevSpeedChart.resize();
      } else {
        if (btnSeries) btnSeries.className = activeClass;
        if (panelSeries) panelSeries.classList.remove('hidden');
        if (ctrlSeries) ctrlSeries.classList.remove('hidden');
        if (unifiedMetricChart) unifiedMetricChart.resize();
      }
    };

    window.toggleUnifiedCadence = function() {
      showCadenceOnUnified = !showCadenceOnUnified;
      const btn = document.getElementById('btn-toggle-cadence');
      if (btn) {
        btn.className = `ml-1 px-2 py-0.5 rounded-lg border transition font-sans font-bold text-[10px] ${showCadenceOnUnified ? 'bg-teal-500/20 text-teal-300 border-teal-500/40' : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'}`;
        btn.innerHTML = `👟 ピッチ重ね表示: ${showCadenceOnUnified ? 'ON' : 'OFF'}`;
      }
      const currentId = parseInt(document.getElementById('activity-select')?.value);
      const act = activities.find(a => a.id === currentId) || activities[activities.length - 1];
      if (act && !isCompareMode) {
        updateUnifiedChart(act);
      }
    };

    // ★走行距離に対する速度・心拍数・ピッチの折れ線グラフ更新
    function updateUnifiedChart(act) {
      const ctx = document.getElementById('unifiedMetricChart');
      if (!ctx) return;
      if (unifiedMetricChart) {
        unifiedMetricChart.destroy();
      }

      const series = act.distance_series || {
        distances: [0, act.distance_km],
        speeds_kmh: [act.speed_kmh, act.speed_kmh],
        heart_rates: [act.avg_hr, act.avg_hr],
        cadences: [act.cadence, act.cadence],
        paces_str: [act.pace_str, act.pace_str],
        altitudes: [0, 0]
      };

      const labels = series.distances.map(d => d + ' km');

      const datasets = [
        {
          label: '心拍数 (bpm)',
          data: series.heart_rates,
          borderColor: '#f43f5e',
          backgroundColor: 'transparent',
          borderWidth: 2,
          tension: 0.25,
          pointRadius: series.distances.length > 50 ? 0 : 2,
          pointHoverRadius: 5,
          fill: false,
          yAxisID: 'y'
        }
      ];

      if (showCadenceOnUnified) {
        datasets.push({
          label: 'ケイデンス (spm)',
          data: series.cadences,
          borderColor: '#2dd4bf',
          backgroundColor: 'transparent',
          borderWidth: 1.8,
          borderDash: [2, 2],
          tension: 0.25,
          pointRadius: series.distances.length > 50 ? 0 : 2,
          pointHoverRadius: 5,
          yAxisID: 'y'
        });
      }

      datasets.push({
        label: '速度 (km/h)',
        data: series.speeds_kmh,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        borderWidth: 2,
        tension: 0.25,
        pointRadius: series.distances.length > 50 ? 0 : 2,
        pointHoverRadius: 5,
        fill: false,
        yAxisID: 'y1'
      });

      if (series.altitudes && series.altitudes.length > 0) {
        datasets.push({
          label: '標高 (m)',
          data: series.altitudes,
          borderColor: 'rgba(168, 85, 247, 0.45)',
          backgroundColor: 'rgba(168, 85, 247, 0.12)',
          borderWidth: 1.2,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: true,
          yAxisID: 'yAlt'
        });
      }

      unifiedMetricChart = new Chart(ctx, {
        type: 'line',
        data: {
          labels: labels,
          datasets: datasets
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false,
          },
          scales: {
            x: {
              grid: { color: 'rgba(255, 255, 255, 0.04)' },
              ticks: {
                color: '#94a3b8',
                maxTicksLimit: 8,
                font: { size: 10 }
              },
              title: {
                display: true,
                text: '走行距離 (km)',
                color: '#64748b',
                font: { size: 10 }
              }
            },
            y: {
              position: 'left',
              title: { display: true, text: showCadenceOnUnified ? '心拍数(bpm) / ケイデンス(spm)' : '心拍数 (bpm)', color: '#f43f5e', font: { size: 10 } },
              min: 100,
              max: 210,
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8', stepSize: 25 }
            },
            y1: {
              position: 'right',
              title: { display: true, text: '走行速度 (km/h)', color: '#10b981', font: { size: 10 } },
              min: 6,
              max: 18,
              grid: { display: false },
              ticks: {
                color: '#10b981',
                stepSize: 2,
                callback: v => v + ' km/h'
              }
            },
            yAlt: {
              position: 'right',
              display: true,
              grid: { display: false },
              ticks: {
                color: '#a855f7',
                font: { size: 9 },
                maxTicksLimit: 4,
                callback: v => v + 'm'
              },
              title: {
                display: true,
                text: '標高(m)',
                color: '#a855f7',
                font: { size: 9 }
              }
            }
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: '#cbd5e1', font: { size: 11, weight: '500' }, boxWidth: 14 }
            },
            tooltip: {
              callbacks: {
                title: ctx => `走行距離: ${series.distances[ctx[0].dataIndex]} km`,
                label: ctx => {
                  const label = ctx.dataset.label;
                  const val = ctx.raw;
                  const idx = ctx.dataIndex;
                  if (label.includes('速度')) {
                    const paceStr = (series.paces_str && series.paces_str[idx]) ? series.paces_str[idx] : '--:--';
                    return `${label}: ${val} km/h (ペース: ${paceStr}/km)`;
                  }
                  if (label.includes('標高')) {
                    return `${label}: ${val} m`;
                  }
                  return `${label}: ${val}`;
                }
              }
            }
          }
        }
      });
    }

    // 履歴テーブルの動的集計サマリーバー更新
    function formatPaceSec(sec) {
      if (!sec || isNaN(sec) || sec <= 0) return '--:--';
      const s = Math.round(sec);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }

    function updateHistoryFilterSummary(labelOverride) {
      const rows = document.querySelectorAll('.activity-row');
      let count = 0;
      let totalDist = 0;
      let weightedPaceSecSum = 0;
      let totalMainKm = 0;
      let weightedMainPaceSecSum = 0;
      let hrSum = 0;
      let hrCount = 0;

      rows.forEach(row => {
        if (row.style.display === 'none') return;
        count++;
        const d = parseFloat(row.getAttribute('data-dist') || '0');
        const pSec = parseFloat(row.getAttribute('data-pace-sec') || '0');
        const mKm = parseFloat(row.getAttribute('data-main-km') || d);
        const mPSec = parseFloat(row.getAttribute('data-main-pace-sec') || pSec);
        const hr = parseFloat(row.getAttribute('data-hr') || '0');

        totalDist += d;
        if (d > 0 && pSec > 0) weightedPaceSecSum += d * pSec;
        if (mKm > 0 && mPSec > 0) {
          totalMainKm += mKm;
          weightedMainPaceSecSum += mKm * mPSec;
        }
        if (hr > 0) {
          hrSum += hr;
          hrCount++;
        }
      });

      const elLabel = document.getElementById('summary-filter-label');
      const elCount = document.getElementById('summary-count');
      const elDist = document.getElementById('summary-dist');
      const elPace = document.getElementById('summary-pace');
      const elMainPace = document.getElementById('summary-main-pace');
      const elHr = document.getElementById('summary-hr');

      if (labelOverride && elLabel) elLabel.textContent = labelOverride;
      if (elCount) elCount.textContent = count;
      if (elDist) elDist.textContent = `${totalDist.toFixed(2)} km`;
      if (elPace) elPace.textContent = `${totalDist > 0 ? formatPaceSec(weightedPaceSecSum / totalDist) : '--:--'} /km`;
      if (elMainPace) elMainPace.textContent = `${totalMainKm > 0 ? formatPaceSec(weightedMainPaceSecSum / totalMainKm) : '--:--'} /km`;
      if (elHr) elHr.textContent = `${hrCount > 0 ? Math.round(hrSum / hrCount) : '--'} bpm`;
    }

    // 履歴テーブルの種別・距離フィルター機能
    function filterActivities(type) {
      const rows = document.querySelectorAll('.activity-row');
      const allButtons = ['all', 'lsd', 'point', 'buildup', 'jog', 'short', 'mid', 'long'];
      const labelMap = {
        all: 'すべて表示中',
        lsd: '🐢 LSD のみ',
        point: '🔥 交代/LT（ポイント走）',
        buildup: '📈 ビルドアップ走',
        jog: '🌱 ジョグ・持続走',
        short: '距離 < 5km',
        mid: '距離 5〜10km',
        long: '距離 10km以上'
      };

      allButtons.forEach(b => {
        const btn = document.getElementById('filter-' + b);
        if (btn) {
          if (b === type) {
            btn.className = 'act-filter-btn px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition shadow-sm';
          } else {
            btn.className = 'act-filter-btn px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition';
          }
        }
      });

      rows.forEach(row => {
        const d = parseFloat(row.getAttribute('data-dist') || '0');
        const actType = (row.getAttribute('data-type') || '').toLowerCase();
        let show = true;

        if (type === 'all') {
          show = true;
        } else if (type === 'lsd') {
          show = actType.includes('lsd');
        } else if (type === 'point') {
          show = actType.includes('lt') || actType.includes('交代') || actType.includes('インターバル') || actType.includes('ファルトレク') || actType.includes('タイムトライアル') || actType.includes('スパート') || actType.includes('ペース走');
        } else if (type === 'buildup') {
          show = actType.includes('ビルドアップ') || actType.includes('加速');
        } else if (type === 'jog') {
          show = actType.includes('ジョグ') || actType.includes('持続走') || actType.includes('原点') || actType.includes('記念');
        } else if (type === 'short') {
          show = (d < 5.0);
        } else if (type === 'mid') {
          show = (d >= 5.0 && d < 10.0);
        } else if (type === 'long') {
          show = (d >= 10.0);
        }

        row.style.display = show ? '' : 'none';
      });

      updateHistoryFilterSummary(labelMap[type] || 'フィルター適用中');
    }

    // 週間走行負荷チャート描画
    function initWeeklyWorkloadChart(data) {
      const ctx = document.getElementById('weeklyWorkloadChart');
      if (!ctx || !data) return;

      const lastIdx = data.distances.length - 1;
      const bgColors = data.distances.map((_, i) => i === lastIdx ? '#10b981' : 'rgba(52, 211, 153, 0.35)');

      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: data.labels,
          datasets: [{
            label: '週間距離',
            data: data.distances,
            backgroundColor: bgColors,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.raw} km (${data.runs[ctx.dataIndex]}回)`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#94a3b8', font: { size: 9 } }
            },
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#64748b', font: { size: 9 }, callback: v => v + 'km' }
            }
          }
        }
      });
    }

    function selectActivity(id) {
      const selectEl = document.getElementById('activity-select');
      if (selectEl) selectEl.value = id;
      updateActivityNavButtons();
      if (isCompareMode) {
        renderCompareActivities();
      } else {
        renderActivity(id);
      }
      const coachSection = document.getElementById('coach-section');
      if (coachSection) coachSection.scrollIntoView({ behavior: 'smooth' });
    }

    // 前後のアクティビティへ移動 (direction: -1 = 過去/前, 1 = 未来/次)
    function navigateActivity(direction) {
      const selectEl = document.getElementById('activity-select');
      if (!selectEl) return;
      const currentIdx = selectEl.selectedIndex;
      // <select> 内は reversed_insights なので、インデックス 0 が最新、末尾が最古
      // direction: -1（過去へ）なら selectIndex を +1、direction: 1（未来へ）なら selectIndex を -1
      const newIdx = currentIdx - direction;
      if (newIdx >= 0 && newIdx < selectEl.options.length) {
        selectEl.selectedIndex = newIdx;
        const newId = parseInt(selectEl.value);
        selectActivity(newId);
      }
    }

    function updateActivityNavButtons() {
      const selectEl = document.getElementById('activity-select');
      const btnPrev = document.getElementById('btn-prev-act');
      const btnNext = document.getElementById('btn-next-act');
      if (!selectEl) return;
      const idx = selectEl.selectedIndex;
      // idx === 0 (最新) -> 次（未来）へは行けない
      if (btnNext) {
        btnNext.disabled = (idx <= 0);
        btnNext.classList.toggle('opacity-30', idx <= 0);
        btnNext.classList.toggle('cursor-not-allowed', idx <= 0);
      }
      // idx === options.length - 1 (最古) -> 前（過去）へは行けない
      if (btnPrev) {
        btnPrev.disabled = (idx >= selectEl.options.length - 1);
        btnPrev.classList.toggle('opacity-30', idx >= selectEl.options.length - 1);
        btnPrev.classList.toggle('cursor-not-allowed', idx >= selectEl.options.length - 1);
      }
    }

    // ==========================================
    // ⚖️ ラン比較モード (Compare Runs)
    // ==========================================
    let isCompareMode = false;
    let currentCompareChartTab = 'laps';

    // 同じ練習種別（または同距離帯）の直近過去ランを自動検索
    function findBestCompareRun(actA) {
      if (!actA || !activities || activities.length < 2) return null;
      const typeA = actA.analysis?.workout_structure?.type || '';
      const distA = actA.distance_km || 0;

      // 1. 基準ランより過去（id < actA.id）で同じ workout_structure.type の直近ランを探す
      const olderRuns = activities.filter(a => a.id < actA.id).sort((a, b) => b.id - a.id);
      if (typeA) {
        const sameTypeOlder = olderRuns.find(a => (a.analysis?.workout_structure?.type || '') === typeA);
        if (sameTypeOlder) return sameTypeOlder;
      }

      // 2. 過去ランの中で距離が近い（±25%以内）直近ランを探す
      const similarDistOlder = olderRuns.find(a => Math.abs((a.distance_km || 0) - distA) <= Math.max(2.0, distA * 0.25));
      if (similarDistOlder) return similarDistOlder;

      // 3. 未来も含めて同種別の別ランを探す
      const otherRuns = activities.filter(a => a.id !== actA.id).sort((a, b) => b.id - a.id);
      if (typeA) {
        const sameTypeAny = otherRuns.find(a => (a.analysis?.workout_structure?.type || '') === typeA);
        if (sameTypeAny) return sameTypeAny;
      }

      // 4. フォールバック：直前のランまたは最新ラン
      return olderRuns[0] || otherRuns[0] || null;
    }

    window.compareWithPrevSameType = function() {
      const currentA = parseInt(document.getElementById('activity-select').value);
      const actA = activities.find(a => a.id === currentA) || activities[activities.length - 1];
      const bestB = findBestCompareRun(actA);
      const selectB = document.getElementById('activity-compare-select');
      if (bestB && selectB) {
        selectB.value = bestB.id;
      }
      if (!isCompareMode) {
        toggleCompareMode();
      } else {
        renderCompareActivities();
      }
    };

    window.switchCompareChartTab = function(tab) {
      currentCompareChartTab = tab;
      const btnLaps = document.getElementById('cmp-chart-tab-laps');
      const btnStream = document.getElementById('cmp-chart-tab-stream');
      const panelLaps = document.getElementById('cmp-chart-panel-laps');
      const panelStream = document.getElementById('cmp-chart-panel-stream');

      const activeClass = 'px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 bg-indigo-500 text-white shadow';
      const inactiveClass = 'px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 text-slate-400 hover:text-white';

      if (tab === 'stream') {
        if (btnLaps) btnLaps.className = inactiveClass;
        if (btnStream) btnStream.className = activeClass;
        if (panelLaps) panelLaps.classList.add('hidden');
        if (panelStream) panelStream.classList.remove('hidden');
        if (unifiedMetricChart) unifiedMetricChart.resize();
      } else {
        if (btnLaps) btnLaps.className = activeClass;
        if (btnStream) btnStream.className = inactiveClass;
        if (panelLaps) panelLaps.classList.remove('hidden');
        if (panelStream) panelStream.classList.add('hidden');
        if (compareLapsChartInstance) compareLapsChartInstance.resize();
      }
    };

    function toggleCompareMode() {
      isCompareMode = !isCompareMode;
      const wrapper = document.getElementById('compare-select-wrapper');
      const btn = document.getElementById('toggle-compare-btn');
      const btnText = document.getElementById('compare-btn-text');
      const labelA = document.getElementById('select-a-label');

      if (isCompareMode) {
        wrapper.classList.remove('hidden');
        wrapper.classList.add('flex');
        btn.className = 'px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white border border-indigo-500 shadow-md transition flex items-center space-x-1.5';
        btnText.textContent = '比較モード中 (解除)';
        labelA.textContent = 'ラン A (基準):';

        const currentA = parseInt(document.getElementById('activity-select').value);
        const actA = activities.find(a => a.id === currentA) || activities[activities.length - 1];
        const selectB = document.getElementById('activity-compare-select');
        if (parseInt(selectB.value) === currentA) {
          const bestB = findBestCompareRun(actA);
          if (bestB) selectB.value = bestB.id;
        }
        renderCompareActivities();
      } else {
        wrapper.classList.add('hidden');
        wrapper.classList.remove('flex');
        btn.className = 'px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition flex items-center space-x-1.5';
        btnText.textContent = 'ラン比較モード';
        labelA.textContent = 'ラン:';
        renderActivity(parseInt(document.getElementById('activity-select').value));
      }
    }

    let compareLapsChartInstance = null;

    function renderCompareActivities() {
      const idA = parseInt(document.getElementById('activity-select').value);
      const idB = parseInt(document.getElementById('activity-compare-select').value);
      const actA = activities.find(a => a.id === idA) || activities[activities.length - 1];
      const actB = activities.find(a => a.id === idB) || activities[0];
      const container = document.getElementById('insight-container');

      const evA = actA.evaluation || {};
      const evB = actB.evaluation || {};
      const qsA = actA.quality_split || {};
      const qsB = actB.quality_split || {};

      const paceDiff = actB.pace_sec - actA.pace_sec;
      const hrDiff = actB.avg_hr - actA.avg_hr;
      const distDiff = actB.distance_km - actA.distance_km;

      const mainPaceA = qsA.main_pace_sec || actA.pace_sec;
      const mainPaceB = qsB.main_pace_sec || actB.pace_sec;
      const mainPaceStrA = qsA.main_pace_str || actA.pace_str;
      const mainPaceStrB = qsB.main_pace_str || actB.pace_str;
      const mainPaceDiff = mainPaceB - mainPaceA;

      const mainHrA = qsA.main_hr || actA.avg_hr;
      const mainHrB = qsB.main_hr || actB.avg_hr;
      const mainHrDiff = mainHrB - mainHrA;

      // 1kmラップ対決テーブル生成
      const lapsA = (actA.distance_series && actA.distance_series.laps) ? actA.distance_series.laps : [];
      const lapsB = (actB.distance_series && actB.distance_series.laps) ? actB.distance_series.laps : [];
      const maxLapsCount = Math.max(lapsA.length, lapsB.length);
      let lapVsRowsHtml = '';
      for (let i = 0; i < maxLapsCount; i++) {
        const lA = lapsA[i];
        const lB = lapsB[i];
        const pDiff = (lA && lB && lA.pace_sec > 0 && lB.pace_sec > 0) ? Math.round(lB.pace_sec - lA.pace_sec) : null;
        const hDiff = (lA && lB && lA.avg_hr > 0 && lB.avg_hr > 0) ? Math.round(lB.avg_hr - lA.avg_hr) : null;
        const isWarmup = (i < 3);
        lapVsRowsHtml += `
          <tr class="hover:bg-slate-800/40 transition font-mono ${isWarmup ? 'opacity-80 bg-slate-950/30' : ''}">
            <td class="py-2 px-3 font-bold text-white whitespace-nowrap">
              Lap ${i + 1} ${isWarmup ? '<span class="text-[9px] px-1 rounded bg-slate-800 text-slate-400 font-sans ml-1">1-3k</span>' : '<span class="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-sans ml-1">本練習</span>'}
            </td>
            <td class="py-2 px-3 text-emerald-300 font-bold whitespace-nowrap">${lA ? `${lA.pace_str}/km <span class="text-[10px] text-slate-400 font-normal">(${lA.avg_hr || '--'}bpm)</span>` : '-'}</td>
            <td class="py-2 px-3 text-sky-300 font-bold whitespace-nowrap">${lB ? `${lB.pace_str}/km <span class="text-[10px] text-slate-400 font-normal">(${lB.avg_hr || '--'}bpm)</span>` : '-'}</td>
            <td class="py-2 px-3 whitespace-nowrap">
              ${pDiff !== null ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${pDiff <= 0 ? 'bg-sky-500/20 text-sky-300' : 'bg-emerald-500/20 text-emerald-300'}">${pDiff <= 0 ? `Bが ${Math.abs(pDiff)}秒速い` : `Aが ${pDiff}秒速い`}</span>` : '-'}
            </td>
            <td class="py-2 px-3 text-xs whitespace-nowrap ${hDiff !== null ? (hDiff <= 0 ? 'text-emerald-400' : 'text-rose-400') : 'text-slate-500'}">
              ${hDiff !== null ? `${hDiff > 0 ? '+' : ''}${hDiff} bpm` : '-'}
            </td>
          </tr>
        `;
      }

      container.innerHTML = `
        <div class="bg-indigo-950/20 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-500/20 pb-3">
            <div class="flex items-center space-x-2">
              <span class="text-xl">⚖️</span>
              <h3 class="text-base font-black text-white">2走の直接比較</h3>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">● Run A: ${actA.date} (${actA.distance_km}km)</span>
              <span class="px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">▲ Run B: ${actB.date} (${actB.distance_km}km)</span>
            </div>
          </div>

          <!-- 比較メトリクス表 (本練習対決を含む8項目) -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-slate-900/90 p-3 rounded-2xl border border-emerald-500/40 shadow-inner">
              <span class="text-[10px] text-emerald-300 font-bold block">⚡ 本練習ペース対決 (4km〜)</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${mainPaceStrA} <span class="text-xs text-slate-500">vs</span> ${mainPaceStrB}</div>
              <span class="text-[10px] font-bold font-mono ${mainPaceDiff <= 0 ? 'text-sky-400' : 'text-emerald-400'}">差: ${mainPaceDiff <= 0 ? '' : '+'}${Math.round(mainPaceDiff)}秒/km (${mainPaceDiff <= 0 ? 'Run B優位' : 'Run A優位'})</span>
            </div>
            <div class="bg-slate-900/90 p-3 rounded-2xl border border-rose-500/30 shadow-inner">
              <span class="text-[10px] text-rose-300 font-bold block">🫀 本練習心拍対決 (4km〜)</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${mainHrA} <span class="text-xs text-slate-500">vs</span> ${mainHrB} <span class="text-xs font-normal">bpm</span></div>
              <span class="text-[10px] font-bold font-mono ${mainHrDiff <= 0 ? 'text-emerald-400' : 'text-amber-400'}">差: ${mainHrDiff <= 0 ? '' : '+'}${mainHrDiff} bpm</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">全区間平均ペース</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${actA.pace_str} vs ${actB.pace_str}</div>
              <span class="text-[10px] font-bold font-mono ${paceDiff <= 0 ? 'text-emerald-400' : 'text-rose-400'}">${paceDiff <= 0 ? '' : '+'}${Math.round(paceDiff)}秒/km</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">全区間平均心拍数</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${actA.avg_hr} vs ${actB.avg_hr} <span class="text-xs font-normal">bpm</span></div>
              <span class="text-[10px] font-bold font-mono ${hrDiff <= 0 ? 'text-emerald-400' : 'text-amber-400'}">${hrDiff <= 0 ? '' : '+'}${hrDiff} bpm</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">走行距離</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${actA.distance_km} vs ${actB.distance_km} <span class="text-xs font-normal">km</span></div>
              <span class="text-[10px] font-bold font-mono ${distDiff >= 0 ? 'text-emerald-400' : 'text-slate-400'}">${distDiff >= 0 ? '+' : ''}${distDiff.toFixed(2)} km</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">有酸素デカップリング</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${evA.decoupling_pct || 0}% vs ${evB.decoupling_pct || 0}%</div>
              <span class="text-[10px] text-slate-400">心拍ドリフト安定度</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">VDOT スコア</span>
              <div class="text-base font-black text-white font-mono mt-0.5">${evA.vdot || '--'} vs ${evB.vdot || '--'}</div>
              <span class="text-[10px] text-emerald-400">走力指数</span>
            </div>
            <div class="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span class="text-[10px] text-slate-500 block">キロ5維持距離</span>
              <div class="text-base font-black text-amber-400 font-mono mt-0.5">${evA.sub50_sustained_km || 0} vs ${evB.sub50_sustained_km || 0} km</div>
              <span class="text-[10px] text-slate-400">サブ50持続力</span>
            </div>
          </div>

          <!-- 比較オーバーレイチャート (タブ切替: 1kmラップ対決 ⇄ 実距離ストリーム比較) -->
          <div class="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div class="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
                <button type="button" id="cmp-chart-tab-laps" onclick="switchCompareChartTab('laps')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 bg-indigo-500 text-white shadow">
                  <span>📊</span>
                  <span>1kmラップ対決チャート (Lap 1〜${maxLapsCount})</span>
                </button>
                <button type="button" id="cmp-chart-tab-stream" onclick="switchCompareChartTab('stream')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 text-slate-400 hover:text-white">
                  <span>📈</span>
                  <span>実距離ストリーム比較 (線形距離軸)</span>
                </button>
              </div>
              <span class="text-[11px] font-mono text-slate-400">● Run A: 緑/赤 vs ▲ Run B: 水色/黄</span>
            </div>

            <!-- Tab 1: 1kmラップ毎のペース＆心拍 オーバーレイ比較グラフ -->
            <div id="cmp-chart-panel-laps" class="space-y-1.5">
              <div class="w-full h-72 sm:h-80 relative bg-slate-900/60 rounded-2xl p-2.5 border border-slate-800/80">
                <canvas id="compareLapsChart"></canvas>
              </div>
              <div class="text-[10px] font-mono text-slate-500 flex justify-between px-1">
                <span>※実線＝ラップペース（上にあるほど高速）、破線＝平均心拍数</span>
                <span>1〜3kmはウォームアップ区間、4km以降が本練習区間</span>
              </div>
            </div>

            <!-- Tab 2: 連続距離軸の速度・心拍オーバーレイ比較グラフ -->
            <div id="cmp-chart-panel-stream" class="space-y-1.5 hidden">
              <div class="w-full h-72 sm:h-80 relative bg-slate-900/60 rounded-2xl p-2.5 border border-slate-800/80">
                <canvas id="unifiedMetricChart"></canvas>
              </div>
              <div class="text-[10px] font-mono text-slate-500 flex justify-between px-1">
                <span>※実走行距離（km）の線形X軸でプロットしているため、異なる走行距離のラン同士でも同一地点で正確に比較できます</span>
                <span>実線＝速度(km/h)・心拍(bpm)</span>
              </div>
            </div>
          </div>

          <!-- 3. 1kmラップ直接対決スプリット表 -->
          ${maxLapsCount > 0 ? `
            <div class="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-4 space-y-2.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-200">⏱️ 1kmラップ毎の直接対決スプリット表</span>
                <span class="text-[11px] text-slate-400 font-mono">Run A (${actA.date}) vs Run B (${actB.date})</span>
              </div>
              <div class="overflow-x-auto max-h-80 overflow-y-auto scrollbar-thin">
                <table class="w-full text-left text-xs">
                  <thead class="bg-slate-950/80 text-slate-400 border-b border-slate-800 sticky top-0">
                    <tr>
                      <th class="py-2 px-3">ラップ</th>
                      <th class="py-2 px-3 text-emerald-400">● Run A (${actA.date})</th>
                      <th class="py-2 px-3 text-sky-400">▲ Run B (${actB.date})</th>
                      <th class="py-2 px-3">ペース比較</th>
                      <th class="py-2 px-3">心拍差 (B-A)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-800/50 text-slate-300">
                    ${lapVsRowsHtml}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}
        </div>
      `;

      updateCompareLapsChart(actA, actB);
      updateCompareChart(actA, actB);
      if (currentCompareChartTab === 'stream' && typeof window.switchCompareChartTab === 'function') {
        window.switchCompareChartTab('stream');
      }
    }

    function updateCompareLapsChart(actA, actB) {
      const ctx = document.getElementById('compareLapsChart');
      if (!ctx) return;
      if (compareLapsChartInstance) {
        compareLapsChartInstance.destroy();
      }

      const lapsA = (actA.distance_series && actA.distance_series.laps) ? actA.distance_series.laps : [];
      const lapsB = (actB.distance_series && actB.distance_series.laps) ? actB.distance_series.laps : [];
      const maxLen = Math.max(lapsA.length, lapsB.length, 1);

      const labels = Array.from({ length: maxLen }, (_, i) => `Lap ${i + 1}`);
      const paceA = Array.from({ length: maxLen }, (_, i) => lapsA[i] && lapsA[i].pace_sec > 0 ? Math.round((lapsA[i].pace_sec / 60) * 100) / 100 : null);
      const paceB = Array.from({ length: maxLen }, (_, i) => lapsB[i] && lapsB[i].pace_sec > 0 ? Math.round((lapsB[i].pace_sec / 60) * 100) / 100 : null);
      const hrA = Array.from({ length: maxLen }, (_, i) => lapsA[i] && lapsA[i].avg_hr > 0 ? lapsA[i].avg_hr : null);
      const hrB = Array.from({ length: maxLen }, (_, i) => lapsB[i] && lapsB[i].avg_hr > 0 ? lapsB[i].avg_hr : null);

      compareLapsChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: `Run A ペース (${actA.date})`,
              data: paceA,
              borderColor: '#10b981',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              borderWidth: 2.5,
              tension: 0.2,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'yPace'
            },
            {
              label: `Run B ペース (${actB.date})`,
              data: paceB,
              borderColor: '#38bdf8',
              backgroundColor: 'rgba(56, 189, 248, 0.1)',
              borderWidth: 2.5,
              tension: 0.2,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'yPace'
            },
            {
              label: `Run A 心拍 (${actA.date})`,
              data: hrA,
              borderColor: '#f43f5e',
              borderDash: [4, 3],
              borderWidth: 1.8,
              tension: 0.2,
              pointRadius: 3,
              yAxisID: 'yHr'
            },
            {
              label: `Run B 心拍 (${actB.date})`,
              data: hrB,
              borderColor: '#fbbf24',
              borderDash: [4, 3],
              borderWidth: 1.8,
              tension: 0.2,
              pointRadius: 3,
              yAxisID: 'yHr'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            x: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#cbd5e1', font: { size: 10 } }
            },
            yPace: {
              position: 'left',
              reverse: true,
              title: { display: true, text: 'ラップペース (分/km ※上が速い)', color: '#10b981', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: {
                color: '#10b981',
                callback: v => formatPaceSec(v * 60)
              }
            },
            yHr: {
              position: 'right',
              title: { display: true, text: '心拍数 (bpm)', color: '#f43f5e', font: { size: 10 } },
              grid: { display: false },
              ticks: { color: '#f43f5e' }
            }
          },
          plugins: {
            legend: { position: 'top', labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 } },
            tooltip: {
              callbacks: {
                label: c => {
                  if (c.dataset.yAxisID === 'yPace') {
                    return `${c.dataset.label}: ${formatPaceSec(c.raw * 60)}/km`;
                  }
                  return `${c.dataset.label}: ${c.raw} bpm`;
                }
              }
            }
          }
        }
      });
    }

    function updateCompareChart(actA, actB) {
      const ctx = document.getElementById('unifiedMetricChart');
      if (!ctx) return;
      if (unifiedMetricChart) {
        unifiedMetricChart.destroy();
      }

      const serA = actA.distance_series || { distances: [0, actA.distance_km], speeds_kmh: [actA.speed_kmh, actA.speed_kmh], heart_rates: [actA.avg_hr, actA.avg_hr] };
      const serB = actB.distance_series || { distances: [0, actB.distance_km], speeds_kmh: [actB.speed_kmh, actB.speed_kmh], heart_rates: [actB.avg_hr, actB.avg_hr] };

      const toXY = (dists, vals) => (dists || []).map((d, i) => ({ x: Number(d), y: Number(vals[i]) })).filter(p => !isNaN(p.x) && !isNaN(p.y));
      const maxDist = Math.max(actA.distance_km || 0, actB.distance_km || 0, 1);

      unifiedMetricChart = new Chart(ctx, {
        type: 'line',
        data: {
          datasets: [
            {
              label: `Run A 心拍 (${actA.date})`,
              data: toXY(serA.distances, serA.heart_rates),
              borderColor: '#f43f5e',
              borderWidth: 2,
              tension: 0.25,
              pointRadius: 0,
              yAxisID: 'y'
            },
            {
              label: `Run B 心拍 (${actB.date})`,
              data: toXY(serB.distances, serB.heart_rates),
              borderColor: '#fbbf24',
              borderDash: [3, 3],
              borderWidth: 2,
              tension: 0.25,
              pointRadius: 0,
              yAxisID: 'y'
            },
            {
              label: `Run A 速度 (${actA.date})`,
              data: toXY(serA.distances, serA.speeds_kmh),
              borderColor: '#10b981',
              backgroundColor: 'rgba(16, 185, 129, 0.05)',
              borderWidth: 2,
              tension: 0.25,
              pointRadius: 0,
              fill: false,
              yAxisID: 'y1'
            },
            {
              label: `Run B 速度 (${actB.date})`,
              data: toXY(serB.distances, serB.speeds_kmh),
              borderColor: '#38bdf8',
              backgroundColor: 'rgba(56, 189, 248, 0.05)',
              borderWidth: 2,
              tension: 0.25,
              pointRadius: 0,
              fill: false,
              yAxisID: 'y1'
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          parsing: false,
          interaction: { mode: 'nearest', axis: 'x', intersect: false },
          scales: {
            x: {
              type: 'linear',
              min: 0,
              max: Math.ceil(maxDist * 10) / 10,
              grid: { color: 'rgba(255, 255, 255, 0.04)' },
              ticks: {
                color: '#94a3b8',
                maxTicksLimit: 10,
                font: { size: 10 },
                callback: v => v + ' km'
              },
              title: { display: true, text: '実走行距離 (km)', color: '#64748b', font: { size: 10 } }
            },
            y: {
              position: 'left',
              title: { display: true, text: '心拍数 (bpm)', color: '#f43f5e', font: { size: 10 } },
              min: 100,
              max: 205,
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8' }
            },
            y1: {
              position: 'right',
              title: { display: true, text: '速度 (km/h)', color: '#10b981', font: { size: 10 } },
              min: 6,
              max: 18,
              grid: { display: false },
              ticks: { color: '#10b981', callback: v => v + ' km/h' }
            }
          },
          plugins: {
            legend: { position: 'top', labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 } },
            tooltip: {
              callbacks: {
                title: items => items.length ? `距離: ${items[0].parsed.x.toFixed(2)} km` : ''
              }
            }
          }
        }
      });
    }

    // ==========================================
    // 📅 カレンダーヒートマップ描画 (Consistency Heatmap)
    // ==========================================
    let activeMonthFilter = null;

    function initCalendarHeatmap() {
      const gridContainer = document.getElementById('heatmap-grid');
      const monthLabelsContainer = document.getElementById('heatmap-month-labels');
      if (!gridContainer || !calendarHeatmap || calendarHeatmap.length === 0) return;

      // 1. 週ごとに分割 (7日単位: 月曜〜日曜)
      const weeks = [];
      for (let i = 0; i < calendarHeatmap.length; i += 7) {
        weeks.push(calendarHeatmap.slice(i, i + 7));
      }

      // 2. 上部月ラベルの配置
      if (monthLabelsContainer) {
        let lastMonth = null;
        let lastYear = null;
        let lastLabelWeekIdx = -99;

        const monthSlotsHtml = weeks.map((week, weekIdx) => {
          // 週の代表日（木曜日 week[3] または 1日が含まれる場合はその月）
          const firstDay = week.find(d => d.day === 1);
          const repDay = firstDay || week[3] || week[0];
          const curMonth = repDay.month;
          const curYear = repDay.year;

          let labelText = '';

          if (weekIdx === 0) {
            labelText = `${curYear}年 ${curMonth}月`;
            lastMonth = curMonth;
            lastYear = curYear;
            lastLabelWeekIdx = weekIdx;
          } else if (curMonth !== lastMonth && (weekIdx - lastLabelWeekIdx >= 2)) {
            if (curYear !== lastYear) {
              labelText = `${curYear}年 ${curMonth}月`;
              lastYear = curYear;
            } else {
              labelText = `${curMonth}月`;
            }
            lastMonth = curMonth;
            lastLabelWeekIdx = weekIdx;
          }

          // 各週スロット（セル列と同じ幅 w-3 sm:w-3.5 shrink-0 relative）
          return `
            <div class="w-3 h-4 sm:w-3.5 shrink-0 relative">
              ${labelText ? `<span class="absolute left-0 top-0 whitespace-nowrap text-[10px] sm:text-[11px] font-bold text-slate-300 font-mono tracking-tight pointer-events-none">${labelText}</span>` : ''}
            </div>
          `;
        }).join('');

        monthLabelsContainer.innerHTML = monthSlotsHtml;
      }

      // 3. 週列・セルの生成
      gridContainer.innerHTML = weeks.map((week) => {
        const cellsHtml = week.map((day) => {
          if (day.is_future) {
            return `
              <div class="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-sm border border-dashed border-slate-800/40 opacity-20 cursor-default"
                   title="${day.date_jp}: 今後の予定">
              </div>
            `;
          }

          const d = day.distance_km;
          let bgClass = 'bg-slate-900 border border-slate-800/80';
          if (d > 0 && d < 4.5) {
            bgClass = 'bg-emerald-950/80 border border-emerald-800/60 hover:border-emerald-400';
          } else if (d >= 4.5 && d < 8.0) {
            bgClass = 'bg-emerald-700 hover:bg-emerald-500 shadow-sm';
          } else if (d >= 8.0 && d < 12.0) {
            bgClass = 'bg-emerald-500 hover:bg-emerald-400 shadow-sm shadow-emerald-500/30';
          } else if (d >= 12.0) {
            bgClass = 'bg-emerald-300 hover:bg-emerald-100 shadow-md shadow-emerald-400/50';
          }

          // 毎月1日には白系リングを付与して月の境界を明確にする
          const firstDayRing = day.is_first_day ? 'ring-1 ring-white/80 shadow-sm' : '';
          const monthKey = `${day.year}-${String(day.month).padStart(2, '0')}`;

          const infoStr = d > 0 
            ? `${day.date_jp}: ${d} km (${day.pace_str}/km, 心拍 ${day.avg_hr} bpm)` 
            : `${day.date_jp}: 休息日 (0 km)`;

          const clickHandler = (d > 0 && day.activity_id !== undefined && day.activity_id !== null)
            ? `onclick="selectActivityAndSwitch(${day.activity_id})"`
            : '';

          return `
            <div class="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-sm ${bgClass} ${firstDayRing} cursor-pointer transition-all duration-150 hover:scale-125 hover:z-20 heatmap-cell"
                 data-info="${infoStr}"
                 data-date-jp="${day.date_jp}"
                 data-dist="${d}"
                 data-pace="${day.pace_str}"
                 data-hr="${day.avg_hr}"
                 data-month-key="${monthKey}"
                 ${clickHandler}
                 onmouseenter="showHeatmapInfo(this)"
                 title="${infoStr}${d > 0 ? ' (クリックで個別分析へ)' : ''}">
            </div>
          `;
        }).join('');

        return `<div class="flex flex-col gap-1 week-col">${cellsHtml}</div>`;
      }).join('');

      // 4. 月別サマリーバッジの描画
      initHeatmapMonthSummary();
    }

    // 月別サマリーバッジ（クリックで月固定、ホバーで月セル強調）
    function initHeatmapMonthSummary() {
      const pillsContainer = document.getElementById('heatmap-month-pills');
      if (!pillsContainer) return;

      // calendarHeatmapから月別合計距離とラン数を集計
      const monthAgg = {};
      calendarHeatmap.forEach(day => {
        if (day.is_future) return;
        const key = `${day.year}-${String(day.month).padStart(2, '0')}`;
        if (!monthAgg[key]) {
          monthAgg[key] = {
            year: day.year,
            month: day.month,
            label: `${day.year}年${day.month}月`,
            shortLabel: `${day.month}月`,
            distance_km: 0.0,
            runs: 0
          };
        }
        if (day.distance_km > 0) {
          monthAgg[key].distance_km += day.distance_km;
          monthAgg[key].runs += (day.runs || 1);
        }
      });

      const monthKeys = Object.keys(monthAgg).sort();
      if (monthKeys.length === 0) return;

      // 月別バッジHTMLを生成
      pillsContainer.innerHTML = monthKeys.map(key => {
        const item = monthAgg[key];
        const distRounded = Math.round(item.distance_km * 10) / 10;
        return `
          <button type="button"
                  class="heatmap-month-pill px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-700/70 hover:border-emerald-500/50 transition-all shrink-0 flex items-center space-x-1.5 cursor-pointer"
                  data-month-key="${key}"
                  onmouseenter="highlightHeatmapMonth('${key}')"
                  onmouseleave="unhighlightHeatmapMonth()"
                  onclick="toggleHeatmapMonthFilter('${key}')"
                  title="${item.label}: 合計${distRounded}km (${item.runs}回)">
            <span class="font-bold text-white text-[11px]">${item.shortLabel}</span>
            <span class="text-emerald-400 font-semibold text-[10px]">${distRounded}km</span>
            <span class="text-slate-500 text-[9px]">(${item.runs}回)</span>
          </button>
        `;
      }).join('');
    }

    function showHeatmapInfo(el) {
      const infoSpan = document.getElementById('heatmap-info');
      if (!infoSpan) return;

      const dateJp = el.getAttribute('data-date-jp');
      const dist = parseFloat(el.getAttribute('data-dist') || '0');
      const pace = el.getAttribute('data-pace') || '--:--';
      const hr = el.getAttribute('data-hr') || '0';

      if (dateJp) {
        if (dist > 0) {
          infoSpan.innerHTML = `
            <span class="text-white font-bold">${dateJp}</span>
            <span class="text-slate-500">:</span>
            <span class="text-emerald-400 font-extrabold text-sm ml-1">${dist} km</span>
            <span class="text-slate-400 ml-1">(${pace}/km, 心拍 ${hr} bpm)</span>
          `;
        } else {
          infoSpan.innerHTML = `
            <span class="text-white font-bold">${dateJp}</span>
            <span class="text-slate-500">:</span>
            <span class="text-slate-400 ml-1">休息日 (0 km)</span>
          `;
        }
      } else {
        const info = el.getAttribute('data-info');
        if (info) infoSpan.innerHTML = `<strong>${info}</strong>`;
      }
    }

    function highlightHeatmapMonth(monthKey) {
      if (activeMonthFilter) return; // フィルター固定中はホバー無効
      const cells = document.querySelectorAll('.heatmap-cell');
      cells.forEach(c => {
        const cellMonth = c.getAttribute('data-month-key');
        if (cellMonth === monthKey) {
          c.classList.add('scale-125', 'ring-2', 'ring-emerald-400', 'z-10');
          c.classList.remove('opacity-20');
        } else {
          c.classList.add('opacity-20');
          c.classList.remove('scale-125', 'ring-2', 'ring-emerald-400', 'z-10');
        }
      });
    }

    function unhighlightHeatmapMonth() {
      if (activeMonthFilter) return;
      const cells = document.querySelectorAll('.heatmap-cell');
      cells.forEach(c => {
        c.classList.remove('opacity-20', 'scale-125', 'ring-2', 'ring-emerald-400', 'z-10');
      });
    }

    function toggleHeatmapMonthFilter(monthKey) {
      const resetBtn = document.getElementById('heatmap-reset-filter');
      const pills = document.querySelectorAll('.heatmap-month-pill');

      if (activeMonthFilter === monthKey) {
        // 解除
        resetHeatmapMonthFilter();
        return;
      }

      activeMonthFilter = monthKey;
      if (resetBtn) resetBtn.classList.remove('hidden');

      // バッジのアクティブ表示
      pills.forEach(p => {
        if (p.getAttribute('data-month-key') === monthKey) {
          p.classList.add('border-emerald-400', 'bg-emerald-500/20', 'text-white');
        } else {
          p.classList.remove('border-emerald-400', 'bg-emerald-500/20', 'text-white');
        }
      });

      // セル強調
      const cells = document.querySelectorAll('.heatmap-cell');
      cells.forEach(c => {
        const cellMonth = c.getAttribute('data-month-key');
        if (cellMonth === monthKey) {
          c.classList.add('scale-110', 'ring-2', 'ring-emerald-400', 'z-10');
          c.classList.remove('opacity-20');
        } else {
          c.classList.add('opacity-20');
          c.classList.remove('scale-110', 'ring-2', 'ring-emerald-400', 'z-10');
        }
      });
    }

    function resetHeatmapMonthFilter() {
      activeMonthFilter = null;
      const resetBtn = document.getElementById('heatmap-reset-filter');
      if (resetBtn) resetBtn.classList.add('hidden');

      const pills = document.querySelectorAll('.heatmap-month-pill');
      pills.forEach(p => {
        p.classList.remove('border-emerald-400', 'bg-emerald-500/20', 'text-white');
      });

      const cells = document.querySelectorAll('.heatmap-cell');
      cells.forEach(c => {
        c.classList.remove('opacity-20', 'scale-110', 'scale-125', 'ring-2', 'ring-emerald-400', 'z-10');
      });
    }

    // ==========================================
    // 🔍 テーブル検索 & ソート機能
    // ==========================================
    let currentSortCol = 0;
    let currentSortAsc = false;

    function handleTableSearch() {
      const query = (document.getElementById('activity-search').value || '').toLowerCase().trim();
      const rows = document.querySelectorAll('.activity-row');
      rows.forEach(row => {
        const searchData = (row.getAttribute('data-search') || '').toLowerCase();
        if (!query || searchData.includes(query)) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
      updateHistoryFilterSummary(query ? `🔍 検索: "${query}"` : 'すべて表示中');
    }

    function sortTable(colIndex, type) {
      const tbody = document.getElementById('activity-tbody');
      if (!tbody) return;
      const rows = Array.from(tbody.querySelectorAll('.activity-row'));

      if (currentSortCol === colIndex) {
        currentSortAsc = !currentSortAsc;
      } else {
        currentSortCol = colIndex;
        currentSortAsc = (type === 'date') ? false : true;
      }

      document.querySelectorAll('#activity-table .sort-icon').forEach(span => span.textContent = '');
      const currentTh = document.querySelectorAll('#activity-table thead th')[colIndex];
      if (currentTh) {
        const iconSpan = currentTh.querySelector('.sort-icon');
        if (iconSpan) iconSpan.textContent = currentSortAsc ? '▲' : '▼';
      }

      rows.sort((a, b) => {
        let valA, valB;
        if (type === 'date') {
          valA = a.getAttribute('data-date') || '';
          valB = b.getAttribute('data-date') || '';
          return currentSortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else if (type === 'num') {
          valA = parseFloat(a.getAttribute(colIndex === 1 ? 'data-dist' : 'data-hr') || '0');
          valB = parseFloat(b.getAttribute(colIndex === 1 ? 'data-dist' : 'data-hr') || '0');
          return currentSortAsc ? valA - valB : valB - valA;
        } else if (type === 'pace') {
          valA = parseFloat(a.getAttribute('data-pace-sec') || '999');
          valB = parseFloat(b.getAttribute('data-pace-sec') || '999');
          return currentSortAsc ? valA - valB : valB - valA;
        }
        return 0;
      });

      rows.forEach(r => tbody.appendChild(r));
    }

    // 初期化：最新のランを表示
    const latestId = activities[activities.length - 1].id;
    document.getElementById('activity-select').value = latestId;
    renderActivity(latestId);
    updateActivityNavButtons();
    updateHistoryFilterSummary('すべて表示中');
    initWeeklyWorkloadChart(weeklyWorkload);
    initCalendarHeatmap();

    // セレクター変更監視
    document.getElementById('activity-select').addEventListener('change', (e) => {
      updateActivityNavButtons();
      if (isCompareMode) {
        renderCompareActivities();
      } else {
        renderActivity(parseInt(e.target.value));
      }
    });

    document.getElementById('activity-compare-select').addEventListener('change', (e) => {
      if (isCompareMode) {
        renderCompareActivities();
      }
    });

    // キーボード左右矢印キー（← / →）で前後のランへ快適に移動
    document.addEventListener('keydown', (e) => {
      const viewActivity = document.getElementById('view-activity');
      if (!viewActivity || viewActivity.classList.contains('hidden')) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateActivity(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateActivity(1);
      }
    });

    // ==========================================
    // トレンドチャート描画 (Chart.js)
    // ==========================================

    // 1. トレーニングボリューム推移 (過去30日ローリング移動合計 / 月別切り替え)
    let volumeChartInstance = null;
    let currentVolumeMode = 'rolling';

    function initVolumeChart(mode = 'rolling') {
      const ctx = document.getElementById('monthlyChart');
      if (!ctx) return;

      if (volumeChartInstance) {
        volumeChartInstance.destroy();
      }

      currentVolumeMode = mode;

      if (mode === 'rolling' && typeof rollingVolume !== 'undefined' && rollingVolume.dates) {
        // 過去30日ローリング移動合計モード
        volumeChartInstance = new Chart(ctx, {
          type: 'line',
          data: {
            labels: rollingVolume.dates,
            datasets: [
              {
                label: '過去30日合計 (km)',
                data: rollingVolume.volumes,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                borderWidth: 2,
                fill: true,
                tension: 0.25,
                pointRadius: 0,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: '#10b981',
                yAxisID: 'y'
              },
              {
                label: '過去30日出走 (回)',
                data: rollingVolume.runs,
                borderColor: '#38bdf8',
                backgroundColor: 'transparent',
                borderWidth: 1.5,
                borderDash: [3, 3],
                tension: 0.25,
                pointRadius: 0,
                pointHoverRadius: 4,
                pointHoverBackgroundColor: '#38bdf8',
                yAxisID: 'y1'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
              mode: 'index',
              intersect: false
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: {
                  color: '#94a3b8',
                  maxTicksLimit: 8
                }
              },
              y: {
                title: { display: true, text: '過去30日合計 km', color: '#94a3b8', font: { size: 10 } },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              },
              y1: {
                position: 'right',
                title: { display: true, text: '出走回', color: '#94a3b8', font: { size: 10 } },
                grid: { display: false },
                ticks: { color: '#94a3b8', stepSize: 1 }
              }
            },
            plugins: {
              legend: {
                labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 }
              },
              tooltip: {
                callbacks: {
                  afterBody: function(tooltipItems) {
                    const idx = tooltipItems[0].dataIndex;
                    const daily = rollingVolume.daily_distances ? rollingVolume.daily_distances[idx] : 0;
                    return daily > 0 ? `当日走行: ${daily} km` : `当日走行: 休息 (0 km)`;
                  }
                }
              }
            }
          }
        });
      } else {
        // カレンダー月別モード
        volumeChartInstance = new Chart(ctx, {
          type: 'bar',
          data: {
            labels: chartData.monthly_labels,
            datasets: [
              {
                type: 'bar',
                label: '月間走行距離 (km)',
                data: chartData.monthly_distances,
                backgroundColor: '#10b981',
                borderRadius: 6,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: '月間出走回数',
                data: chartData.monthly_runs,
                borderColor: '#38bdf8',
                backgroundColor: '#38bdf8',
                tension: 0.3,
                yAxisID: 'y1'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
              y: {
                title: { display: true, text: 'km', color: '#94a3b8' },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              },
              y1: {
                position: 'right',
                title: { display: true, text: '回', color: '#94a3b8' },
                grid: { display: false },
                ticks: { color: '#94a3b8', stepSize: 1 }
              }
            },
            plugins: {
              legend: { labels: { color: '#cbd5e1', font: { size: 11 } } }
            }
          }
        });
      }
    }

    function toggleVolumeChartMode(mode) {
      const btnRolling = document.getElementById('btn-vol-rolling');
      const btnMonthly = document.getElementById('btn-vol-monthly');
      const title = document.getElementById('volume-chart-title');
      const desc = document.getElementById('volume-chart-desc');
      const badge = document.getElementById('volume-chart-badge');
      const statsBox = document.getElementById('rolling-volume-stats');

      if (mode === 'rolling') {
        if (btnRolling) btnRolling.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition-all shadow-sm';
        if (btnMonthly) btnMonthly.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        if (title) title.textContent = '過去30日間の合計走行距離 (移動累計)';
        if (desc) desc.textContent = 'その日から過去30日間のスライディングウィンドウ合計走行距離推移';
        if (badge) {
          badge.textContent = 'Rolling 30 Days';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono';
        }
        if (statsBox) statsBox.style.display = '';
        initVolumeChart('rolling');
      } else {
        if (btnMonthly) btnMonthly.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition-all shadow-sm';
        if (btnRolling) btnRolling.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        if (title) title.textContent = '月別走行距離 & 出走回数';
        if (desc) desc.textContent = 'カレンダー月ごとの走行ボリュームと出走回数の推移';
        if (badge) {
          badge.textContent = 'Monthly Calendar';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-400 border border-sky-500/30 font-mono';
        }
        if (statsBox) statsBox.style.display = 'none';
        initVolumeChart('monthly');
      }
    }

    // 初期化実行 (デフォルト: 過去30日ローリング合計)
    initVolumeChart('rolling');

    // 2. ペース & 心拍数推移 (全体平均 vs 本練習区間のみ 切替対応)
    let paceHrChartInstance = null;
    let currentPaceHrMode = 'overall';

    function initPaceHrChart(mode = 'overall') {
      const ctx = document.getElementById('paceHrChart');
      if (!ctx || !chartData) return;

      if (paceHrChartInstance) {
        paceHrChartInstance.destroy();
      }
      currentPaceHrMode = mode;

      const isQuality = (mode === 'quality' && chartData.quality_paces_min);
      const paceData = isQuality ? chartData.quality_paces_min : chartData.paces_min;
      const hrData = isQuality ? chartData.quality_hrs : chartData.avg_hrs;
      const paceLabel = isQuality ? '本練習ペース (分/km)' : '平均ペース (分/km)';
      const hrLabel = isQuality ? '本練習心拍 (bpm)' : '平均心拍 (bpm)';

      paceHrChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: chartData.dates,
          datasets: [
            {
              label: paceLabel,
              data: paceData,
              borderColor: isQuality ? '#a3e635' : '#34d399',
              backgroundColor: isQuality ? 'rgba(163, 230, 53, 0.12)' : 'rgba(52, 211, 153, 0.1)',
              yAxisID: 'yPace',
              tension: 0.2,
              borderWidth: 2
            },
            {
              label: hrLabel,
              data: hrData,
              borderColor: '#f43f5e',
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              yAxisID: 'yHr',
              tension: 0.2,
              borderWidth: 1.8
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 7 } },
            yPace: {
              reverse: true, // ペースは小さいほど速いので反転
              title: { display: true, text: 'ペース (分/km)', color: '#94a3b8' },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: {
                color: '#94a3b8',
                callback: val => {
                  const min = Math.floor(val);
                  const sec = Math.round((val - min) * 60);
                  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
                }
              }
            },
            yHr: {
              position: 'right',
              title: { display: true, text: '心拍数 (bpm)', color: '#94a3b8' },
              grid: { display: false },
              ticks: { color: '#94a3b8' }
            }
          },
          plugins: {
            legend: { labels: { color: '#cbd5e1', font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: ctx => {
                  if (ctx.dataset.yAxisID === 'yPace') {
                    const val = ctx.raw;
                    const min = Math.floor(val);
                    const sec = Math.round((val - min) * 60);
                    return `${ctx.dataset.label}: ${min}:${sec < 10 ? '0' : ''}${sec}/km`;
                  }
                  return `${ctx.dataset.label}: ${ctx.raw} bpm`;
                }
              }
            }
          }
        }
      });
    }

    function togglePaceHrMode(mode) {
      const btnOverall = document.getElementById('btn-pace-overall');
      const btnQuality = document.getElementById('btn-pace-quality');
      const desc = document.getElementById('pace-hr-chart-desc');

      if (mode === 'overall') {
        if (btnOverall) btnOverall.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition-all shadow-sm';
        if (btnQuality) btnQuality.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        if (desc) desc.textContent = 'ペース（分/km）は上にいくほど高速（全区間平均）';
        initPaceHrChart('overall');
      } else {
        if (btnQuality) btnQuality.className = 'px-2.5 py-1 rounded-lg bg-lime-400 text-slate-950 font-bold transition-all shadow-sm';
        if (btnOverall) btnOverall.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        if (desc) desc.textContent = '⚡ 本練習区間のみ（LSD・ジョグは全区間、交代走・LT走等は3kmアップ除外）';
        initPaceHrChart('quality');
      }
    }

    // 初期化実行 (デフォルト: 全体平均)
    initPaceHrChart('overall');

    // 3. 有酸素効率 (スピード対心肺機能スコア: AEI時系列推移 & 散布図)
    let aeiTrendChartInstance = null;
    let scatterChartInstance = null;
    let vo2maxTrendChartInstance = null;

    if (document.getElementById('vo2maxTrendChart') && vo2maxData && vo2maxData.has_data && vo2maxData.history) {
      const vo2Labels = vo2maxData.history.map(h => h.date);
      const vo2Values = vo2maxData.history.map(h => h.vo2max);
      vo2maxTrendChartInstance = new Chart(document.getElementById('vo2maxTrendChart'), {
        type: 'line',
        data: {
          labels: vo2Labels,
          datasets: [
            {
              label: 'Garmin VO2max',
              data: vo2Values,
              borderColor: '#a78bfa',
              backgroundColor: 'rgba(139, 92, 246, 0.14)',
              borderWidth: 2,
              pointBackgroundColor: '#c4b5fd',
              pointBorderColor: '#7c3aed',
              pointRadius: 3,
              pointHoverRadius: 6,
              tension: 0.25,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 7 } },
            y: {
              title: { display: true, text: 'VO2max (mL/kg/min)', color: '#94a3b8', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono' } }
            }
          },
          plugins: {
            legend: {
              display: true,
              labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 }
            },
            tooltip: {
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              titleColor: '#f8fafc',
              bodyColor: '#c4b5fd',
              borderColor: 'rgba(139, 92, 246, 0.4)',
              borderWidth: 1,
              callbacks: {
                label: (ctx) => `VO2max: ${ctx.parsed.y} mL/kg/min`
              }
            }
          }
        }
      });
    }

    if (document.getElementById('aeiTrendChart') && chartData.aeis) {
      aeiTrendChartInstance = new Chart(document.getElementById('aeiTrendChart'), {
        type: 'line',
        data: {
          labels: chartData.dates,
          datasets: [
            {
              label: '有酸素効率 (AEI)',
              data: chartData.aeis,
              borderColor: '#06b6d4',
              backgroundColor: 'rgba(6, 182, 212, 0.1)',
              borderWidth: 1.5,
              pointBackgroundColor: '#22d3ee',
              pointBorderColor: '#0891b2',
              pointRadius: 3.5,
              pointHoverRadius: 6,
              tension: 0.2,
              fill: true
            },
            {
              label: '5走移動平均トレンド',
              data: chartData.aei_rolling,
              borderColor: '#f59e0b',
              backgroundColor: 'transparent',
              borderWidth: 2.5,
              pointRadius: 0,
              tension: 0.35
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            mode: 'index',
            intersect: false
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 7 } },
            y: {
              title: { display: true, text: 'AEI スコア (速度÷心拍×100)', color: '#94a3b8', font: { size: 10 } },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono' } }
            }
          },
          plugins: {
            legend: {
              labels: { color: '#cbd5e1', font: { size: 11, family: 'Noto Sans JP' }, boxWidth: 12 }
            },
            tooltip: {
              callbacks: {
                title: items => items[0]?.label || '',
                label: ctx => {
                  const idx = ctx.dataIndex;
                  if (ctx.datasetIndex === 0) {
                    const dist = chartData.distances ? chartData.distances[idx] : '';
                    const pace = chartData.pace_labels ? chartData.pace_labels[idx] : '';
                    const hr = chartData.avg_hrs ? chartData.avg_hrs[idx] : '';
                    return `AEI: ${ctx.raw} (${dist}km | ${pace}/km | ${hr} bpm)`;
                  } else {
                    return `5走移動平均: ${ctx.raw}`;
                  }
                }
              }
            }
          }
        }
      });
    }

    if (document.getElementById('scatterChart') && chartData.scatter_hr_pace) {
      scatterChartInstance = new Chart(document.getElementById('scatterChart'), {
        type: 'scatter',
        data: {
          datasets: [{
            label: '各アクティビティ',
            data: chartData.scatter_hr_pace,
            backgroundColor: '#818cf8',
            pointRadius: 6,
            pointHoverRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              title: { display: true, text: 'ペース (分/km)', color: '#94a3b8' },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: {
                color: '#94a3b8',
                callback: val => {
                  const min = Math.floor(val);
                  const sec = Math.round((val - min) * 60);
                  return `${min}:${sec < 10 ? '0' : ''}${sec}`;
                }
              }
            },
            y: {
              title: { display: true, text: '平均心拍数 (bpm)', color: '#94a3b8' },
              grid: { color: 'rgba(255, 255, 255, 0.06)' },
              ticks: { color: '#94a3b8' }
            }
          },
          plugins: {
            tooltip: {
              callbacks: {
                label: ctx => {
                  const p = ctx.raw;
                  const min = Math.floor(p.x);
                  const sec = Math.round((p.x - min) * 60);
                  return `${p.date}: ${p.dist}km | ${min}:${sec < 10 ? '0' : ''}${sec}/km | ${p.y} bpm`;
                }
              }
            },
            legend: { display: false }
          }
        }
      });
    }

    // 有酸素効率チャート表示モード切替
    window.toggleAeiChartMode = function(mode) {
      const btnTrend = document.getElementById('btn-aei-trend');
      const btnScatter = document.getElementById('btn-aei-scatter');
      const btnVo2max = document.getElementById('btn-aei-vo2max');
      const containerTrend = document.getElementById('aei-trend-container');
      const containerScatter = document.getElementById('aei-scatter-container');
      const containerVo2max = document.getElementById('aei-vo2max-container');
      const title = document.getElementById('aei-chart-title');
      const desc = document.getElementById('aei-chart-desc');
      const badge = document.getElementById('aei-chart-badge');

      const inactiveBtnClass = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
      if (btnTrend) btnTrend.className = inactiveBtnClass;
      if (btnScatter) btnScatter.className = inactiveBtnClass;
      if (btnVo2max) btnVo2max.className = inactiveBtnClass;
      if (containerTrend) containerTrend.classList.add('hidden');
      if (containerScatter) containerScatter.classList.add('hidden');
      if (containerVo2max) containerVo2max.classList.add('hidden');

      if (mode === 'trend') {
        if (btnTrend) btnTrend.className = 'px-2.5 py-1 rounded-lg bg-cyan-500 text-slate-950 font-bold transition-all shadow-sm';
        if (containerTrend) containerTrend.classList.remove('hidden');
        if (title) title.textContent = '有酸素効率指数 AEI (心肺機能スコア)';
        if (desc) desc.textContent = '速度(km/h) ÷ 心拍数 × 100。高いほど心肺に余裕を持って速く走れる指標（各走 ＆ 5走移動平均）';
        if (badge && chartData.aei_stats) {
          badge.textContent = `最新: ${chartData.aei_stats.latest}`;
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-mono';
        }
        if (aeiTrendChartInstance) {
          setTimeout(() => aeiTrendChartInstance.resize(), 50);
        }
      } else if (mode === 'vo2max') {
        if (btnVo2max) btnVo2max.className = 'px-2.5 py-1 rounded-lg bg-violet-500 text-white font-bold transition-all shadow-sm';
        if (containerVo2max) containerVo2max.classList.remove('hidden');
        if (title) title.textContent = 'Garmin VO2max (最大酸素摂取量) 推移';
        if (desc) {
          desc.textContent = (vo2maxData && vo2maxData.has_data)
            ? `Garmin推定値 (過去最高: ${vo2maxData.peak} / 初期比: ${vo2maxData.diff >= 0 ? '+' : ''}${vo2maxData.diff} / フィットネス年齢: ${vo2maxData.fitness_age ?? '--'}歳)`
            : 'Garmin VO2max 履歴データがありません';
        }
        if (badge) {
          badge.textContent = (vo2maxData && vo2maxData.has_data) ? `最新: ${vo2maxData.latest}` : 'No Data';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30 font-mono';
        }
        if (vo2maxTrendChartInstance) {
          setTimeout(() => vo2maxTrendChartInstance.resize(), 50);
        }
      } else {
        if (btnScatter) btnScatter.className = 'px-2.5 py-1 rounded-lg bg-indigo-500 text-white font-bold transition-all shadow-sm';
        if (containerScatter) containerScatter.classList.remove('hidden');
        if (title) title.textContent = '有酸素効率 (心拍数 vs ペース分布)';
        if (desc) desc.textContent = '左下（低心拍かつ速いペース）にあるほど有酸素能力が高い状態';
        if (badge) {
          badge.textContent = 'Correlation Plot';
          badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-mono';
        }
        if (scatterChartInstance) {
          setTimeout(() => scatterChartInstance.resize(), 50);
        }
      }
    };

    // ==========================================
    // 🔬 4. ピッチ vs 歩幅 バイオメカニクスチャート (散布図 ⇄ 月別推移 切替・大規模改善7)
    // ==========================================
    let formChartInstance = null;

    function renderFormChart(mode) {
      const formCtx = document.getElementById('formChart');
      if (!formCtx) return;
      if (formChartInstance) {
        formChartInstance.destroy();
      }

      if (mode === 'scatter' && formEvolution && formEvolution.scatter_points && formEvolution.scatter_points.length > 0) {
        const pts = formEvolution.scatter_points;
        const highCadencePts = pts.filter(p => p.cadence >= 175).map(p => ({ x: p.speed_kmh, y: p.stride_m, raw: p }));
        const midCadencePts = pts.filter(p => p.cadence >= 170 && p.cadence < 175).map(p => ({ x: p.speed_kmh, y: p.stride_m, raw: p }));
        const lowCadencePts = pts.filter(p => p.cadence < 170).map(p => ({ x: p.speed_kmh, y: p.stride_m, raw: p }));

        formChartInstance = new Chart(formCtx, {
          type: 'scatter',
          data: {
            datasets: [
              {
                label: '高ピッチ域 (175+ spm)',
                data: highCadencePts,
                backgroundColor: 'rgba(244, 63, 94, 0.85)',
                borderColor: '#fb7185',
                pointRadius: 5.5,
                pointHoverRadius: 8
              },
              {
                label: '標準ピッチ域 (170-174 spm)',
                data: midCadencePts,
                backgroundColor: 'rgba(45, 212, 191, 0.85)',
                borderColor: '#5eead4',
                pointRadius: 5,
                pointHoverRadius: 7.5
              },
              {
                label: 'イージーピッチ域 (<170 spm)',
                data: lowCadencePts,
                backgroundColor: 'rgba(56, 189, 248, 0.75)',
                borderColor: '#7dd3fc',
                pointRadius: 4.5,
                pointHoverRadius: 7
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: function(evt, elements) {
              if (elements && elements.length > 0) {
                const el = elements[0];
                const pt = this.data.datasets[el.datasetIndex].data[el.index];
                if (pt && pt.raw && typeof pt.raw.id === 'number') {
                  selectActivityAndSwitch(pt.raw.id);
                }
              }
            },
            scales: {
              x: {
                title: { display: true, text: '巡航速度 (km/h) ※右ほど高速 (12.0km/h = 5:00/km)', color: '#94a3b8', font: { size: 10 } },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              },
              y: {
                title: { display: true, text: '平均歩幅 (m)', color: '#94a3b8', font: { size: 10 } },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              }
            },
            plugins: {
              legend: { labels: { color: '#cbd5e1', font: { size: 10 }, boxWidth: 10 } },
              tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                titleColor: '#f8fafc',
                bodyColor: '#cbd5e1',
                padding: 10,
                callbacks: {
                  title: function(items) {
                    const r = items[0]?.raw?.raw;
                    return r ? `${r.date} (${r.distance_km}km • ${r.shoe || 'ラン'})` : '';
                  },
                  label: function(ctx) {
                    const r = ctx.raw?.raw;
                    if (!r) return '';
                    return `ペース ${r.pace_str}/km (${r.speed_kmh}km/h) ｜ ピッチ ${r.cadence}spm × 歩幅 ${r.stride_m}m (HR ${r.avg_hr})`;
                  }
                }
              }
            }
          }
        });
      } else {
        formChartInstance = new Chart(formCtx, {
          type: 'line',
          data: {
            labels: (formEvolution && formEvolution.months) ? formEvolution.months : chartData.dates,
            datasets: [
              {
                label: '月平均ピッチ (spm)',
                data: (formEvolution && formEvolution.cadences) ? formEvolution.cadences : chartData.cadences,
                borderColor: '#2dd4bf',
                backgroundColor: 'rgba(45, 212, 191, 0.1)',
                yAxisID: 'yCadence',
                tension: 0.25,
                pointRadius: 3
              },
              {
                label: '月平均歩幅 (m)',
                data: (formEvolution && formEvolution.strides) ? formEvolution.strides : chartData.strides,
                borderColor: '#c084fc',
                backgroundColor: 'rgba(192, 132, 252, 0.1)',
                yAxisID: 'yStride',
                tension: 0.25,
                pointRadius: 3
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
              yCadence: {
                title: { display: true, text: 'ピッチ (spm)', color: '#2dd4bf' },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#2dd4bf' }
              },
              yStride: {
                position: 'right',
                title: { display: true, text: '歩幅 (m)', color: '#c084fc' },
                grid: { display: false },
                ticks: { color: '#c084fc' }
              }
            },
            plugins: {
              legend: { labels: { color: '#cbd5e1', font: { size: 11 } } }
            }
          }
        });
      }
    }

    window.toggleFormChartMode = function(mode) {
      const btnScatter = document.getElementById('btn-form-scatter');
      const btnMonthly = document.getElementById('btn-form-monthly');
      if (btnScatter && btnMonthly) {
        if (mode === 'scatter') {
          btnScatter.className = 'px-2.5 py-1 rounded-lg bg-teal-500 text-slate-950 font-bold transition-all shadow-sm';
          btnMonthly.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        } else {
          btnMonthly.className = 'px-2.5 py-1 rounded-lg bg-teal-500 text-slate-950 font-bold transition-all shadow-sm';
          btnScatter.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        }
      }
      renderFormChart(mode);
    };

    renderFormChart('scatter');

    // ==========================================
    // 🫀 トレーニング負荷 (CTL / ATL / TSB) ピーキング＆未来予測シミュレーター（大規模改善8）
    // ==========================================
    let trainingLoadChartInstance = null;

    function renderTrainingLoadChart(mode) {
      const trainingLoadCtx = document.getElementById('trainingLoadChart');
      if (!trainingLoadCtx || !trainingLoad || !trainingLoad.dates || trainingLoad.dates.length === 0) return;

      if (trainingLoadChartInstance) {
        trainingLoadChartInstance.destroy();
      }

      const pf = trainingLoad.peaking_forecast;
      if (mode === 'peaking' && pf && pf.dates && pf.dates.length > 0) {
        trainingLoadChartInstance = new Chart(trainingLoadCtx, {
          data: {
            labels: pf.dates.map(d => d.slice(5).replace('-', '/')),
            datasets: [
              {
                type: 'line',
                label: 'CTL 実績 (体力)',
                data: pf.actual_ctl,
                borderColor: '#10b981',
                borderWidth: 2.5,
                tension: 0.3,
                pointRadius: 0,
                pointHoverRadius: 4,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: `CTL 予測 (〜${pf.pred_end_label || '+14日'})`,
                data: pf.pred_ctl,
                borderColor: '#10b981',
                borderWidth: 2.5,
                borderDash: [5, 4],
                tension: 0.3,
                pointRadius: function(ctx) {
                  const d = pf.dates[ctx.dataIndex];
                  return (Array.isArray(pf.race_dates) && pf.race_dates.includes(d)) ? 5 : 0;
                },
                pointBackgroundColor: '#10b981',
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: 'ATL 実績 (疲労)',
                data: pf.actual_atl,
                borderColor: '#f59e0b',
                borderWidth: 2,
                tension: 0.3,
                pointRadius: 0,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: 'ATL 予測',
                data: pf.pred_atl,
                borderColor: '#f59e0b',
                borderWidth: 2,
                borderDash: [4, 4],
                tension: 0.3,
                pointRadius: 0,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: 'TSB 実績 (調子)',
                data: pf.actual_tsb,
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.08)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                pointRadius: 0,
                yAxisID: 'yTsb'
              },
              {
                type: 'line',
                label: 'TSB ピーキング予測',
                data: pf.pred_tsb,
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.14)',
                borderWidth: 2,
                borderDash: [3, 3],
                fill: true,
                tension: 0.3,
                pointRadius: function(ctx) {
                  const d = pf.dates[ctx.dataIndex];
                  return (Array.isArray(pf.race_dates) && pf.race_dates.includes(d)) ? 6 : 0;
                },
                pointBackgroundColor: '#f43f5e',
                pointBorderColor: '#fff',
                pointBorderWidth: 1.5,
                yAxisID: 'yTsb'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 9, font: { size: 10 } } },
              y: {
                title: { display: true, text: 'CTL / ATL', color: '#94a3b8', font: { size: 10 } },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              },
              yTsb: {
                position: 'right',
                title: { display: true, text: 'TSB (調子)', color: '#38bdf8', font: { size: 10 } },
                grid: { display: false },
                ticks: {
                  color: '#38bdf8',
                  callback: function(val) { return (val > 0 ? '+' : '') + val; }
                }
              }
            },
            plugins: {
              legend: {
                labels: {
                  color: '#cbd5e1',
                  font: { size: 10 },
                  boxWidth: 10,
                  filter: function(item) {
                    return !item.text.includes('ATL 予測') && !item.text.includes('TSB 実績');
                  }
                }
              },
              tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                titleColor: '#f8fafc',
                bodyColor: '#cbd5e1',
                padding: 10,
                callbacks: {
                  title: function(items) {
                    const idx = items[0]?.dataIndex;
                    const d = pf.dates[idx] || '';
                    const lbl = pf.labels[idx] || '';
                    return `${d} (${lbl})`;
                  },
                  label: function(context) {
                    if (context.parsed.y === null || context.parsed.y === undefined) return null;
                    const val = context.parsed.y;
                    const name = context.dataset.label;
                    if (context.dataset.yAxisID === 'yTsb') {
                      return `${name}: ${val > 0 ? '+' : ''}${val} (当日朝コンディション)`;
                    }
                    return `${name}: ${val}`;
                  }
                }
              }
            }
          }
        });
      } else {
        trainingLoadChartInstance = new Chart(trainingLoadCtx, {
          data: {
            labels: trainingLoad.dates,
            datasets: [
              {
                type: 'line',
                label: 'CTL (体力・42日適応)',
                data: trainingLoad.ctl,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.05)',
                borderWidth: 2.5,
                fill: false,
                tension: 0.3,
                pointRadius: 0,
                pointHoverRadius: 4,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: 'ATL (疲労・7日負荷)',
                data: trainingLoad.atl,
                borderColor: '#f59e0b',
                backgroundColor: 'rgba(245, 158, 11, 0.05)',
                borderWidth: 2,
                fill: false,
                tension: 0.3,
                pointRadius: 0,
                pointHoverRadius: 4,
                yAxisID: 'y'
              },
              {
                type: 'line',
                label: 'TSB (調子)',
                data: trainingLoad.tsb,
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                borderWidth: 1.5,
                borderDash: [3, 3],
                fill: true,
                tension: 0.3,
                pointRadius: 0,
                pointHoverRadius: 4,
                yAxisID: 'yTsb'
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
              x: { grid: { display: false }, ticks: { color: '#94a3b8', maxTicksLimit: 8 } },
              y: {
                title: { display: true, text: 'CTL / ATL (負荷スコア)', color: '#94a3b8' },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8' }
              },
              yTsb: {
                position: 'right',
                title: { display: true, text: 'TSB (調子)', color: '#38bdf8' },
                grid: { display: false },
                ticks: {
                  color: '#38bdf8',
                  callback: function(val) { return (val > 0 ? '+' : '') + val; }
                }
              }
            },
            plugins: {
              legend: { labels: { color: '#cbd5e1', font: { size: 11 } } }
            }
          }
        });
      }
    }

    window.toggleTrainingLoadMode = function(mode) {
      const btnPeaking = document.getElementById('btn-load-peaking');
      const btnAll = document.getElementById('btn-load-all');
      if (btnPeaking && btnAll) {
        if (mode === 'peaking') {
          btnPeaking.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition-all shadow-sm';
          btnAll.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        } else {
          btnAll.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold transition-all shadow-sm';
          btnPeaking.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-white transition-all';
        }
      }
      renderTrainingLoadChart(mode);
    };

    renderTrainingLoadChart('peaking');

    // ==========================================
    // 🧭 Cockpit サブタブ切り替えロジック
    // ==========================================
    function resizeVisibleCharts(container) {
      if (!container || typeof Chart === 'undefined') return;
      container.querySelectorAll('canvas').forEach(canvas => {
        const chart = Chart.getChart(canvas);
        if (chart) {
          chart.resize();
          chart.update('none');
        }
      });
    }

    function switchCockpitSubtab(subtabName) {
      const panels = {
        overview: document.getElementById('cockpit-panel-overview'),
        condition: document.getElementById('cockpit-panel-condition'),
        records: document.getElementById('cockpit-panel-records')
      };

      const buttons = {
        overview: document.getElementById('subtab-overview'),
        condition: document.getElementById('subtab-condition'),
        records: document.getElementById('subtab-records'),
        all: document.getElementById('subtab-all')
      };

      Object.keys(buttons).forEach(k => {
        if (buttons[k]) {
          if (k === subtabName) {
            buttons[k].classList.add('active');
          } else {
            buttons[k].classList.remove('active');
          }
        }
      });

      if (subtabName === 'all') {
        Object.values(panels).forEach(el => {
          if (el) el.classList.remove('hidden');
        });
      } else {
        Object.keys(panels).forEach(k => {
          if (panels[k]) {
            if (k === subtabName) {
              panels[k].classList.remove('hidden');
            } else {
              panels[k].classList.add('hidden');
            }
          }
        });
      }

      // 非表示から表示に切り替わったChart.jsキャンバスをリサイズ
      requestAnimationFrame(() => {
        resizeVisibleCharts(document.getElementById('view-cockpit'));
      });
    }

    // ==========================================
    // 🔀 5-View 切り替えナビゲーションロジック
    // ==========================================
    function switchView(viewName) {
      const views = {
        cockpit: document.getElementById('view-cockpit'),
        activity: document.getElementById('view-activity'),
        trends: document.getElementById('view-trends'),
        schedule: document.getElementById('view-schedule'),
        races: document.getElementById('view-races')
      };

      const tabs = {
        cockpit: document.getElementById('tab-cockpit'),
        activity: document.getElementById('tab-activity'),
        trends: document.getElementById('tab-trends'),
        schedule: document.getElementById('tab-schedule'),
        races: document.getElementById('tab-races'),
        all: document.getElementById('tab-all')
      };

      // タブボタンスタイル更新
      Object.keys(tabs).forEach(k => {
        if (tabs[k]) {
          if (k === viewName) {
            tabs[k].classList.add('active');
          } else {
            tabs[k].classList.remove('active');
          }
        }
      });

      // パネル表示切り替え
      if (viewName === 'all') {
        Object.values(views).forEach(el => {
          if (el) el.classList.remove('hidden');
        });
        switchCockpitSubtab('all');
        history.replaceState(null, null, '#all');
      } else {
        Object.keys(views).forEach(k => {
          if (views[k]) {
            if (k === viewName) {
              views[k].classList.remove('hidden');
            } else {
              views[k].classList.add('hidden');
            }
          }
        });
        history.replaceState(null, null, '#' + viewName);
      }

      requestAnimationFrame(() => {
        if (viewName === 'races' || viewName === 'all') {
          initRaceRadarCharts();
          initRaceGpsMaps();
          initRaceElevSpeedCharts();
        }
        resizeVisibleCharts(document.querySelector('main'));
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // ==========================================
    // カラーテーマ切り替え機能
    // ==========================================
    function setTheme(themeName) {
      const validThemes = ['volt', 'cyan', 'emerald', 'orange'];
      if (!validThemes.includes(themeName)) {
        themeName = 'volt';
      }

      if (themeName === 'volt') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', themeName);
      }
      localStorage.setItem('running_analytics_theme', themeName);

      // テーマドットのアクティブスタイル更新
      document.querySelectorAll('.theme-dot').forEach(dot => {
        if (dot.getAttribute('onclick')?.includes(`'${themeName}'`)) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }

    // 初期テーマの復元
    try {
      const savedTheme = localStorage.getItem('running_analytics_theme') || 'volt';
      setTheme(savedTheme);
    } catch (e) {
      console.warn('localStorage access failed:', e);
    }

    // テーブルから個別分析へジャンプ
    function selectActivityAndSwitch(id) {
      selectActivity(id);
      switchView('activity');
      const coachSec = document.getElementById('coach-section');
      if (coachSec) {
        coachSec.scrollIntoView({ behavior: 'smooth' });
      }
    }

    // 練習予定・大会記録タブ用フィルタ＆切替ロジック
    function filterSchedule(mode) {
      document.querySelectorAll('.sched-filter-btn').forEach(btn => {
        btn.classList.remove('active', 'bg-amber-500/20', 'text-amber-300', 'border', 'border-amber-500/40');
        btn.classList.add('text-slate-400');
      });
      const activeBtn = document.getElementById('btn-' + mode);
      if (activeBtn) {
        activeBtn.classList.add('active', 'bg-amber-500/20', 'text-amber-300', 'border', 'border-amber-500/40');
        activeBtn.classList.remove('text-slate-400');
      }
      const pastBanner = document.getElementById('past-days-banner');
      if (pastBanner) {
        pastBanner.style.display = (mode === 'upcoming') ? '' : 'none';
      }
      document.querySelectorAll('.sched-row').forEach(row => {
        const cat = row.getAttribute('data-category');
        const status = row.getAttribute('data-status');
        const hasRun = row.getAttribute('data-hasrun') === 'true';
        let show = true;
        if (mode === 'run') {
          show = ['point', 'long', 'easy', 'race'].includes(cat) || hasRun;
        } else if (mode === 'point') {
          show = ['point', 'long', 'race'].includes(cat);
        } else if (mode === 'rest') {
          show = ['rest', 'kanto', 'swim'].includes(cat);
        } else if (mode === 'upcoming') {
          show = status === 'upcoming' || status === 'today';
        }
        row.style.display = show ? '' : 'none';
      });
    }

    function scrollToToday() {
      const todayRow = document.getElementById('today-sched-row');
      if (todayRow) {
        if (todayRow.style.display === 'none') {
          filterSchedule('all');
        }
        todayRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        todayRow.classList.add('ring-2', 'ring-indigo-400');
        setTimeout(() => todayRow.classList.remove('ring-2', 'ring-indigo-400'), 2000);
      }
    }

    function switchRaceSplitTab(race) {
      const yoronBtn = document.getElementById('split-tab-yoron');
      const nahaBtn = document.getElementById('split-tab-naha');
      const yoronPanel = document.getElementById('split-panel-yoron');
      const nahaPanel = document.getElementById('split-panel-naha');
      if (!yoronBtn || !nahaBtn || !yoronPanel || !nahaPanel) return;
      if (race === 'naha') {
        nahaPanel.classList.remove('hidden');
        yoronPanel.classList.add('hidden');
        nahaBtn.className = 'px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 transition';
        yoronBtn.className = 'px-3 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition';
      } else {
        yoronPanel.classList.remove('hidden');
        nahaPanel.classList.add('hidden');
        yoronBtn.className = 'px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 transition';
        nahaBtn.className = 'px-3 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition';
      }
    }

    function filterRaces(cat) {
      document.querySelectorAll('.race-filter-btn').forEach((btn) => {
        btn.className = 'race-filter-btn px-3 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition';
      });
      const active = document.getElementById('race-filter-' + cat);
      if (active) {
        active.className = 'race-filter-btn px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition';
      }
      document.querySelectorAll('.race-card').forEach((card) => {
        if (cat === 'all' || card.dataset.category === cat) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
      requestAnimationFrame(() => {
        initRaceRadarCharts();
        initRaceGpsMaps();
        initRaceElevSpeedCharts();
        resizeVisibleCharts(document.getElementById('view-races'));
      });
    }

    function initRaceRadarCharts() {
      if (typeof Chart === 'undefined') return;
      document.querySelectorAll('.race-radar-chart').forEach((canvas) => {
        if (canvas.dataset.initialized === 'true') return;
        if (canvas.offsetParent === null) return;
        let labels = [];
        let values = [];
        try {
          labels = JSON.parse(canvas.dataset.labels || '[]');
          values = JSON.parse(canvas.dataset.values || '[]');
        } catch (e) {
          return;
        }
        if (!labels.length || !values.length) return;
        canvas.dataset.initialized = 'true';
        new Chart(canvas.getContext('2d'), {
          type: 'radar',
          data: {
            labels: labels,
            datasets: [{
              label: '評価スコア',
              data: values,
              backgroundColor: 'rgba(16, 185, 129, 0.22)',
              borderColor: '#34d399',
              borderWidth: 2,
              pointBackgroundColor: '#fbbf24',
              pointBorderColor: '#0f172a',
              pointRadius: 3.5,
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              r: {
                min: 50,
                max: 100,
                ticks: { stepSize: 10, display: false },
                grid: { color: 'rgba(148, 163, 184, 0.18)' },
                angleLines: { color: 'rgba(148, 163, 184, 0.18)' },
                pointLabels: { color: '#cbd5e1', font: { size: 11, weight: 'bold' } }
              }
            },
            plugins: {
              legend: { display: false }
            }
          }
        });
      });
    }

    const raceGpsRegistry = {};

    function _lerpColorHex(c1, c2, t) {
      const clamp = Math.max(0, Math.min(1, t));
      const r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
      const r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
      const r = Math.round(r1 + (r2 - r1) * clamp);
      const g = Math.round(g1 + (g2 - g1) * clamp);
      const b = Math.round(b1 + (b2 - b1) * clamp);
      return `rgb(${r},${g},${b})`;
    }

    function _computeRaceScale(pts) {
      const validP = pts.map((p) => p[3]).filter((v) => v != null && v > 150 && v < 720).sort((a, b) => a - b);
      const pFast = validP.length ? validP[Math.floor(validP.length * 0.1)] : 300;
      const pSlow = validP.length ? validP[Math.floor(validP.length * 0.9)] : 380;
      const pMid = Math.round((pFast + pSlow) / 2);

      const validHr = pts.map((p) => p[4]).filter((v) => v != null && v > 60 && v < 220).sort((a, b) => a - b);
      const hrLow = validHr.length ? validHr[Math.floor(validHr.length * 0.1)] : 155;
      const hrHigh = validHr.length ? validHr[Math.floor(validHr.length * 0.9)] : 190;
      const hrMid = Math.round((hrLow + hrHigh) / 2);

      const validEl = pts.map((p) => p[5]).filter((v) => v != null && !isNaN(v)).sort((a, b) => a - b);
      const elLow = validEl.length ? Math.floor(validEl[0]) : 0;
      const elHigh = validEl.length ? Math.ceil(validEl[validEl.length - 1]) : 60;
      const elMid = Math.round((elLow + elHigh) / 2);

      return {
        pFast,
        pMid,
        pSlow: Math.max(pFast + 20, pSlow),
        hrLow,
        hrMid,
        hrHigh: Math.max(hrLow + 10, hrHigh),
        elLow,
        elMid,
        elHigh: Math.max(elLow + 10, elHigh),
      };
    }

    function _paceSecToRgbaDynamic(ps, scale, alpha) {
      const s = scale || { pFast: 300, pMid: 335, pSlow: 380 };
      const val = ps || s.pMid;
      let rgbStr;
      if (val <= s.pMid) {
        const denom = Math.max(10, s.pMid - s.pFast);
        rgbStr = _lerpColorHex('#ef4444', '#22c55e', (val - s.pFast) / denom);
      } else {
        const denom = Math.max(10, s.pSlow - s.pMid);
        rgbStr = _lerpColorHex('#22c55e', '#1d4ed8', (val - s.pMid) / denom);
      }
      if (alpha === undefined || alpha >= 1) return rgbStr;
      return rgbStr.replace('rgb(', 'rgba(').replace(')', `,${alpha})`);
    }

    function _raceSegmentColor(pt, mode, scale) {
      const s = scale || { pFast: 300, pMid: 335, pSlow: 380, hrLow: 155, hrMid: 175, hrHigh: 190, elLow: 0, elMid: 30, elHigh: 60 };
      if (mode === 'hr') {
        const hr = pt[4] || s.hrMid;
        if (hr <= s.hrMid) return _lerpColorHex('#38bdf8', '#fbbf24', (hr - s.hrLow) / Math.max(5, s.hrMid - s.hrLow));
        return _lerpColorHex('#fbbf24', '#f43f5e', (hr - s.hrMid) / Math.max(5, s.hrHigh - s.hrMid));
      }
      if (mode === 'elev') {
        const el = pt[5] != null ? pt[5] : s.elMid;
        if (el <= s.elMid) return _lerpColorHex('#38bdf8', '#34d399', (el - s.elLow) / Math.max(5, s.elMid - s.elLow));
        return _lerpColorHex('#34d399', '#f97316', (el - s.elMid) / Math.max(5, s.elHigh - s.elMid));
      }
      return _paceSecToRgbaDynamic(pt[3], s, 1);
    }

    function _fmtPaceSec(sec) {
      if (sec == null || isNaN(sec) || sec <= 0) return '--:--';
      const total = Math.round(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${String(s).padStart(2, '0')}`;
    }

    function _renderRaceGpsSegments(raceId, mode) {
      const entry = raceGpsRegistry[raceId];
      if (!entry) return;
      const { data, routeLayer, scale } = entry;
      routeLayer.clearLayers();
      const pts = data.points || [];
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const color = _raceSegmentColor(p2, mode, scale);
        const seg = L.polyline([[p1[0], p1[1]], [p2[0], p2[1]]], {
          color,
          weight: 5,
          opacity: 0.92,
          lineCap: 'round',
        });
        seg.bindTooltip(
          `<div style="font-family:monospace;font-size:11px;">
            <b>${p2[2]} km地点</b><br>
            ペース: ${_fmtPaceSec(p2[3])}/km<br>
            心拍: ${p2[4] || '--'} bpm / 標高: ${p2[5] != null ? p2[5] + 'm' : '--'}
          </div>`,
          { sticky: true, direction: 'top', opacity: 0.92 }
        );
        seg.addTo(routeLayer);
      }
      entry.mode = mode;

      ['pace', 'hr', 'elev'].forEach((m) => {
        const btn = document.querySelector(`[data-gps-btn="${raceId}-${m}"]`);
        if (!btn) return;
        if (m === mode) {
          btn.className = 'px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition';
        } else {
          btn.className = 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-slate-200 transition';
        }
      });

      const legendEl = document.getElementById(`race-gps-legend-${raceId}`);
      if (legendEl && legendEl.firstElementChild) {
        if (mode === 'hr') {
          legendEl.firstElementChild.innerHTML = `🫀 心拍色分け：<span class="text-sky-400 font-bold">■ 〜${scale.hrLow}bpm</span> ➔ <span class="text-amber-300 font-bold">■ ${scale.hrMid}bpm</span> ➔ <span class="text-rose-400 font-bold">■ ${scale.hrHigh}bpm〜</span>`;
        } else if (mode === 'elev') {
          legendEl.firstElementChild.innerHTML = `⛰️ 標高色分け：<span class="text-sky-400 font-bold">■ 低地 (${scale.elLow}m)</span> ➔ <span class="text-emerald-400 font-bold">■ 中腹 (${scale.elMid}m)</span> ➔ <span class="text-orange-400 font-bold">■ 最高点 (${scale.elHigh}m)</span>`;
        } else {
          legendEl.firstElementChild.innerHTML = `⚡ ペース色分け：<span class="text-blue-400 font-bold">■ 遅い (${_fmtPaceSec(scale.pSlow)}/km〜)</span> ➔ <span class="text-green-400 font-bold">■ 中間 (${_fmtPaceSec(scale.pMid)}/km)</span> ➔ <span class="text-red-400 font-bold">■ 速い (${_fmtPaceSec(scale.pFast)}/km〜)</span>`;
        }
      }
    }

    function setRaceGpsMode(raceId, mode) {
      _renderRaceGpsSegments(raceId, mode);
    }

    function _fitRaceMapSafely(entry) {
      if (!entry || !entry.map || !entry.bounds) return;
      const runFit = () => {
        entry.map.invalidateSize({ animate: false });
        entry.map.fitBounds(entry.bounds, { padding: [26, 26], maxZoom: 15, animate: false });
      };
      runFit();
      requestAnimationFrame(runFit);
      setTimeout(runFit, 180);
    }

    function initRaceGpsMaps() {
      if (typeof L === 'undefined') return;
      document.querySelectorAll('.race-gps-map').forEach((el) => {
        const raceId = el.dataset.raceId;
        if (!raceId) return;
        if (el.offsetParent === null) return;

        if (raceGpsRegistry[raceId]) {
          _fitRaceMapSafely(raceGpsRegistry[raceId]);
          return;
        }

        const dataEl = document.getElementById(`race-gps-data-${raceId}`);
        if (!dataEl) return;
        let data = null;
        try {
          data = JSON.parse(dataEl.textContent || '{}');
        } catch (e) {
          return;
        }
        if (!data || !data.points || data.points.length < 2) return;

        const map = L.map(el, {
          zoomControl: true,
          scrollWheelZoom: false,
        });
        const darkGsiLayer = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
          maxZoom: 18,
          className: 'dark-gsi-tiles',
        });
        const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: '&copy; Esri World Imagery',
          maxZoom: 18,
        });
        const stdGsiLayer = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank">国土地理院</a>',
          maxZoom: 18,
        });
        darkGsiLayer.addTo(map);
        L.control.layers(
          {
            '🌑 ダーク地図 (地理院)': darkGsiLayer,
            '🛰️ 航空写真 (Esri)': satelliteLayer,
            '🗺️ 標準地図 (地理院)': stdGsiLayer,
          },
          null,
          { position: 'topright', collapsed: true }
        ).addTo(map);

        const routeLayer = L.layerGroup().addTo(map);

        // Start / Finish / 5km マーカー
        const makePin = (text, bg, border) => L.divIcon({
          className: '',
          html: `<div style="background:${bg};color:#0f172a;border:2px solid ${border};border-radius:9999px;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:10px;font-family:monospace;box-shadow:0 2px 6px rgba(0,0,0,0.6);">${text}</div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        if (data.start) {
          L.marker([data.start.lat, data.start.lon], { icon: makePin('S', '#34d399', '#ecfdf5') })
            .bindTooltip('スタート (0km)', { direction: 'top' })
            .addTo(map);
        }
        if (data.finish) {
          L.marker([data.finish.lat, data.finish.lon], { icon: makePin('G', '#fbbf24', '#fffbeb') })
            .bindTooltip('ゴール', { direction: 'top' })
            .addTo(map);
        }
        (data.milestones || []).forEach((ms) => {
          L.marker([ms.lat, ms.lon], {
            icon: L.divIcon({
              className: '',
              html: `<div style="background:rgba(15,23,42,0.92);color:#e2e8f0;border:1.5px solid #38bdf8;border-radius:8px;padding:1px 5px;font-weight:800;font-size:10px;font-family:monospace;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,0.5);">${ms.km}k</div>`,
              iconSize: [28, 18],
              iconAnchor: [14, 9],
            }),
          }).bindTooltip(`${ms.km}km地点 (HR ${ms.hr || '--'} / 標高 ${ms.elev != null ? ms.elev + 'm' : '--'})`, { direction: 'top' })
            .addTo(map);
        });

        const bounds = L.latLngBounds(data.points.map((p) => [p[0], p[1]]));
        const scale = _computeRaceScale(data.points);

        raceGpsRegistry[raceId] = { map, data, routeLayer, bounds, scale, mode: 'pace' };
        _renderRaceGpsSegments(raceId, 'pace');
        _fitRaceMapSafely(raceGpsRegistry[raceId]);
      });
    }

    function _paceSecToRgba(ps, alpha) {
      const val = ps || 335;
      let rgbStr;
      if (val <= 335) {
        rgbStr = _lerpColorHex('#ef4444', '#22c55e', (val - 300) / 35);
      } else {
        rgbStr = _lerpColorHex('#22c55e', '#1d4ed8', (val - 335) / 45);
      }
      if (alpha === undefined || alpha >= 1) return rgbStr;
      return rgbStr.replace('rgb(', 'rgba(').replace(')', `,${alpha})`);
    }

    function _buildHorizontalColorGradient(chart, colorArray) {
      const { ctx, chartArea } = chart;
      if (!chartArea || !colorArray.length) return 'rgba(16, 185, 129, 0.25)';
      const grad = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
      const n = colorArray.length;
      if (n === 1) {
        grad.addColorStop(0, colorArray[0]);
        grad.addColorStop(1, colorArray[0]);
        return grad;
      }
      const step = Math.max(1, Math.floor(n / 80));
      for (let i = 0; i < n; i += step) {
        grad.addColorStop(i / (n - 1), colorArray[i]);
      }
      grad.addColorStop(1, colorArray[n - 1]);
      return grad;
    }

    function initRaceElevSpeedCharts() {
      if (typeof Chart === 'undefined') return;
      document.querySelectorAll('.race-elev-speed-chart').forEach((canvas) => {
        if (canvas.dataset.initialized === 'true') return;
        if (canvas.offsetParent === null) return;
        const raceId = canvas.dataset.raceId;
        if (!raceId) return;
        const dataEl = document.getElementById(`race-gps-data-${raceId}`);
        if (!dataEl) return;
        let data = null;
        try {
          data = JSON.parse(dataEl.textContent || '{}');
        } catch (e) {
          return;
        }
        const pts = (data && data.points) || [];
        if (pts.length < 2) return;

        const scale = _computeRaceScale(pts);
        const dists = pts.map((p) => Number(p[2]));
        const elevs = pts.map((p) => (p[5] != null ? Number(p[5]) : 0));
        const paces = pts.map((p) => p[3] || scale.pMid);
        const hrs = pts.map((p) => p[4]);
        const xyElevs = dists.map((d, i) => ({ x: d, y: elevs[i] }));
        const maxDist = dists[dists.length - 1] || 21.1;
        const fillColors = paces.map((ps) => _paceSecToRgbaDynamic(ps, scale, 0.38));
        const lineColors = paces.map((ps) => _paceSecToRgbaDynamic(ps, scale, 0.95));

        const inlineLegend = document.getElementById(`race-elev-legend-${raceId}`);
        if (inlineLegend) {
          inlineLegend.innerHTML = `<span class="text-blue-400 font-bold">■ 遅い (${_fmtPaceSec(scale.pSlow)}/km〜)</span> ➔ <span class="text-green-400 font-bold">■ 中間 (${_fmtPaceSec(scale.pMid)}/km)</span> ➔ <span class="text-red-400 font-bold">■ 速い (${_fmtPaceSec(scale.pFast)}/km〜)</span>`;
        }

        canvas.dataset.initialized = 'true';
        new Chart(canvas.getContext('2d'), {
          type: 'line',
          data: {
            datasets: [
              {
                label: '標高 (m) ※色＝走行ペース',
                data: xyElevs,
                borderWidth: 2.5,
                tension: 0.25,
                pointRadius: 0,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: '#ffffff',
                fill: 'origin',
                backgroundColor: (ctx) => _buildHorizontalColorGradient(ctx.chart, fillColors),
                segment: {
                  borderColor: (ctx) => lineColors[ctx.p1DataIndex] || '#34d399',
                },
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            parsing: false,
            interaction: { mode: 'nearest', axis: 'x', intersect: false },
            scales: {
              x: {
                type: 'linear',
                min: 0,
                max: Number(maxDist.toFixed(2)),
                grid: { color: 'rgba(255, 255, 255, 0.04)' },
                ticks: {
                  color: '#94a3b8',
                  stepSize: maxDist >= 15 ? 2 : 1,
                  font: { size: 10 },
                  callback: (v) => `${Number(v)} km`,
                },
              },
              y: {
                beginAtZero: true,
                title: { display: true, text: '標高 (m)', color: '#94a3b8', font: { size: 10 } },
                grid: { color: 'rgba(255, 255, 255, 0.06)' },
                ticks: { color: '#94a3b8', font: { size: 10 }, callback: (v) => v + 'm' },
              },
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: (items) => (items[0] ? `${dists[items[0].dataIndex].toFixed(2)} km 地点` : ''),
                  label: (c) => {
                    const idx = c.dataIndex;
                    const ps = paces[idx];
                    const kmh = ps > 0 ? (3600 / ps).toFixed(1) : '--';
                    const hr = hrs[idx] != null ? `${hrs[idx]} bpm` : '--';
                    return [
                      `標高: ${elevs[idx]} m`,
                      `ペース: ${_fmtPaceSec(ps)} /km (${kmh} km/h)`,
                      `心拍: ${hr}`,
                    ];
                  },
                },
              },
            },
          },
        });
      });
    }

    let elevSpeedModalChart = null;
    let elevSpeedModalPayload = null;
    let elevSpeedModalShowPace = false;
    let elevSpeedModalShowHr = false;
    let elevSpeedModalGranKm = 0;

    function _aggregateElevSeries(p, binKm) {
      const n = p.dists.length;
      const totalKm = n ? p.dists[n - 1] : 0;
      if (binKm <= 0 || n < 2) {
        const tooltipTitles = p.dists.map((d) => `${Number(d).toFixed(2)} km 地点`);
        const grades = p.dists.map((d, i) => {
          const i0 = Math.max(0, i - 1);
          const i1 = Math.min(n - 1, i + 1);
          const dd = (p.dists[i1] - p.dists[i0]) * 1000;
          if (dd <= 1) return null;
          return ((p.elevs[i1] - p.elevs[i0]) / dd) * 100;
        });
        const fillColors = p.pacesSec.map((ps) => p.colorMapper(ps, 0.42));
        const lineColors = p.pacesSec.map((ps) => p.colorMapper(ps, 0.96));
        return {
          xs: p.dists,
          maxDist: totalKm,
          tooltipTitles,
          elevs: p.elevs,
          pacesSec: p.pacesSec,
          hrs: p.hrs,
          grades,
          elevGains: new Array(n).fill(null),
          elevLosses: new Array(n).fill(null),
          fillColors,
          lineColors,
          isBinned: false,
        };
      }

      const bins = new Map();
      for (let i = 0; i < n; i++) {
        const d = p.dists[i];
        const idx = Math.floor(d / binKm);
        if (!bins.has(idx)) {
          bins.set(idx, {
            idx,
            startDist: d,
            endDist: d,
            startElev: p.elevs[i],
            endElev: p.elevs[i],
            lastElev: p.elevs[i],
            gainM: 0,
            lossM: 0,
            elevSum: 0,
            elevCnt: 0,
            speedSum: 0,
            speedCnt: 0,
            hrSum: 0,
            hrCnt: 0,
          });
        }
        const b = bins.get(idx);
        b.endDist = d;
        b.endElev = p.elevs[i];
        const stepDiff = p.elevs[i] - b.lastElev;
        if (stepDiff > 0) b.gainM += stepDiff;
        else if (stepDiff < 0) b.lossM += -stepDiff;
        b.lastElev = p.elevs[i];
        if (p.elevs[i] != null && !isNaN(p.elevs[i])) {
          b.elevSum += p.elevs[i];
          b.elevCnt++;
        }
        if (p.pacesSec[i] != null && p.pacesSec[i] > 120 && p.pacesSec[i] < 900) {
          b.speedSum += 3600 / p.pacesSec[i];
          b.speedCnt++;
        }
        if (p.hrs[i] != null && !isNaN(p.hrs[i]) && p.hrs[i] > 40) {
          b.hrSum += p.hrs[i];
          b.hrCnt++;
        }
      }

      const sorted = Array.from(bins.values()).sort((a, b) => a.idx - b.idx);
      const xs = [];
      const tooltipTitles = [];
      const elevs = [];
      const pacesSec = [];
      const hrs = [];
      const grades = [];
      const elevGains = [];
      const elevLosses = [];

      sorted.forEach((b, k) => {
        const rangeStart = b.idx * binKm;
        const rangeEnd = Math.min((b.idx + 1) * binKm, totalKm);
        const xVal = Number(((rangeStart + rangeEnd) / 2).toFixed(2));
        xs.push(xVal);
        const dec = binKm < 1 ? 2 : 1;
        tooltipTitles.push(`${rangeStart.toFixed(dec)} 〜 ${rangeEnd.toFixed(dec)} km 区間`);

        const avgElev = b.elevCnt ? Number((b.elevSum / b.elevCnt).toFixed(1)) : 0;
        const avgPace = b.speedCnt ? Math.round(3600 / (b.speedSum / b.speedCnt)) : null;
        const avgHr = b.hrCnt ? Math.round(b.hrSum / b.hrCnt) : null;
        const prevElev = k > 0 ? sorted[k - 1].endElev : b.startElev;
        const prevDist = k > 0 ? sorted[k - 1].endDist : b.startDist;
        const deltaElev = b.endElev - prevElev;
        const deltaM = (b.endDist - prevDist) * 1000;
        const grade = deltaM > 5 ? (deltaElev / deltaM) * 100 : null;

        elevs.push(avgElev);
        pacesSec.push(avgPace);
        hrs.push(avgHr);
        grades.push(grade);
        elevGains.push(Number(b.gainM.toFixed(1)));
        elevLosses.push(Number(b.lossM.toFixed(1)));
      });

      const fillColors = pacesSec.map((ps) => p.colorMapper(ps, 0.42));
      const lineColors = pacesSec.map((ps) => p.colorMapper(ps, 0.96));
      return {
        xs,
        maxDist: totalKm,
        tooltipTitles,
        elevs,
        pacesSec,
        hrs,
        grades,
        elevGains,
        elevLosses,
        fillColors,
        lineColors,
        isBinned: true,
      };
    }

    function _syncElevModalControls() {
      const p = elevSpeedModalPayload;
      if (!p) return;
      const totalKm = p.dists.length ? p.dists[p.dists.length - 1] : 0;
      const btn5km = document.getElementById('elev-gran-5km');
      if (btn5km) {
        btn5km.classList.toggle('hidden', totalKm < 10);
      }
      document.querySelectorAll('[data-elev-gran]').forEach((btn) => {
        const val = parseFloat(btn.dataset.elevGran);
        const active = Math.abs(val - elevSpeedModalGranKm) < 1e-6;
        btn.className = active
          ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 transition'
          : 'px-2.5 py-1 rounded-lg text-slate-400 hover:text-slate-200 transition';
      });

      const hasPace = Array.isArray(p.pacesSec) && p.pacesSec.some((v) => v != null && v > 0);
      const paceBtn = document.getElementById('elev-modal-pace-btn');
      if (paceBtn) {
        paceBtn.classList.toggle('hidden', !hasPace);
        if (elevSpeedModalShowPace && hasPace) {
          paceBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold border border-amber-400/60 bg-amber-400/20 text-amber-200 transition';
          paceBtn.textContent = '⚡ ペース (ON)';
        } else {
          paceBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold border border-slate-700 bg-slate-950 text-slate-300 hover:text-white hover:border-amber-400/60 transition';
          paceBtn.textContent = '⚡ ペース';
        }
      }

      const hasHr = Array.isArray(p.hrs) && p.hrs.some((v) => v != null && !isNaN(v));
      const hrBtn = document.getElementById('elev-modal-hr-btn');
      if (hrBtn) {
        hrBtn.classList.toggle('hidden', !hasHr);
        if (elevSpeedModalShowHr && hasHr) {
          hrBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold border border-rose-500/60 bg-rose-500/20 text-rose-200 transition';
          hrBtn.textContent = '🫀 心拍 (ON)';
        } else {
          hrBtn.className = 'px-3 py-1 rounded-lg text-xs font-bold border border-slate-700 bg-slate-950 text-slate-300 hover:text-white hover:border-rose-500/50 transition';
          hrBtn.textContent = '🫀 心拍';
        }
      }
    }

    function _renderElevSpeedModalChart() {
      const canvas = document.getElementById('elev-speed-modal-canvas');
      if (!canvas || !elevSpeedModalPayload || typeof Chart === 'undefined') return;
      if (elevSpeedModalChart) {
        elevSpeedModalChart.destroy();
        elevSpeedModalChart = null;
      }
      _syncElevModalControls();

      const p = elevSpeedModalPayload;
      const series = _aggregateElevSeries(p, elevSpeedModalGranKm);
      const hasPace = series.pacesSec.some((v) => v != null && v > 0);
      const hasHr = series.hrs.some((v) => v != null && !isNaN(v));
      const showDots = series.isBinned && series.xs.length <= 45;
      const isCompact = window.innerWidth < 640;
      const maxDist = Number((series.maxDist || 10).toFixed(2));
      const xStep = elevSpeedModalGranKm >= 5 ? 5 : maxDist >= 18 ? 2 : maxDist >= 8 ? 1 : 0.5;

      const datasets = [
        {
          label: '標高 (m) ※色＝走行ペース',
          data: series.xs.map((x, i) => ({ x, y: series.elevs[i] })),
          yAxisID: 'y',
          borderWidth: 3,
          tension: series.isBinned ? 0.2 : 0.25,
          pointRadius: showDots ? 3.5 : 0,
          pointBackgroundColor: (ctx) => series.lineColors[ctx.dataIndex] || '#34d399',
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#ffffff',
          fill: 'origin',
          backgroundColor: (ctx) => _buildHorizontalColorGradient(ctx.chart, series.fillColors),
          segment: {
            borderColor: (ctx) => series.lineColors[ctx.p1DataIndex] || '#34d399',
          },
        },
      ];

      const scales = {
        x: {
          type: 'linear',
          min: 0,
          max: maxDist,
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: {
            color: '#cbd5e1',
            stepSize: xStep,
            font: { size: isCompact ? 10 : 11 },
            callback: (v) => `${Number(v)} km`,
          },
          title: { display: !isCompact, text: '走行距離 (km)', color: '#94a3b8', font: { size: 11, weight: 'bold' } },
        },
        y: {
          position: 'left',
          beginAtZero: true,
          title: { display: !isCompact, text: '標高 (m)', color: '#cbd5e1', font: { size: 11, weight: 'bold' } },
          grid: { color: 'rgba(255, 255, 255, 0.07)' },
          ticks: { color: '#cbd5e1', font: { size: isCompact ? 10 : 11 }, callback: (v) => v + 'm' },
        },
      };

      if (elevSpeedModalShowPace && hasPace) {
        const validPaces = series.pacesSec.filter((v) => v != null && v > 150 && v < 720).sort((a, b) => a - b);
        const p05 = validPaces.length ? validPaces[Math.floor(validPaces.length * 0.05)] : 270;
        const p95 = validPaces.length ? validPaces[Math.floor(validPaces.length * 0.95)] : 420;
        const minP = Math.max(180, Math.floor((p05 - 15) / 10) * 10);
        const maxP = Math.min(600, Math.ceil((p95 + 20) / 10) * 10);
        datasets.push({
          label: 'ペース (分/km)',
          data: series.xs.map((x, i) => ({
            x,
            y: series.pacesSec[i] != null ? Math.min(maxP, Math.max(minP, series.pacesSec[i])) : null,
          })),
          yAxisID: 'yPace',
          borderColor: 'rgba(251, 191, 36, 0.95)',
          backgroundColor: 'transparent',
          borderWidth: 2.2,
          tension: 0.25,
          pointRadius: showDots ? 3 : 0,
          pointBackgroundColor: '#fbbf24',
          pointHoverRadius: 5,
          pointHoverBackgroundColor: '#fde68a',
          fill: false,
        });
        scales.yPace = {
          position: 'right',
          reverse: true,
          min: minP,
          max: maxP,
          title: { display: !isCompact, text: 'ペース (上ほど速い)', color: '#fcd34d', font: { size: 11, weight: 'bold' } },
          grid: { drawOnChartArea: false },
          ticks: {
            color: '#fcd34d',
            font: { size: isCompact ? 10 : 11 },
            callback: (v) => `${_fmtPaceSec(v)}`,
          },
        };
      }

      if (elevSpeedModalShowHr && hasHr) {
        const validHrs = series.hrs.filter((v) => v != null && v > 60 && v < 220);
        const minHr = validHrs.length ? Math.max(80, Math.floor((Math.min(...validHrs) - 10) / 5) * 5) : 120;
        const maxHr = validHrs.length ? Math.min(210, Math.ceil((Math.max(...validHrs) + 5) / 5) * 5) : 195;
        datasets.push({
          label: '心拍数 (bpm)',
          data: series.xs.map((x, i) => ({ x, y: series.hrs[i] })),
          yAxisID: 'yHr',
          borderColor: 'rgba(251, 113, 133, 0.92)',
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 3],
          tension: 0.25,
          pointRadius: showDots ? 2.5 : 0,
          pointBackgroundColor: '#fb7185',
          pointHoverRadius: 5,
          pointHoverBackgroundColor: '#fda4af',
          fill: false,
        });
        scales.yHr = {
          position: 'right',
          suggestedMin: minHr,
          suggestedMax: maxHr,
          title: { display: !isCompact, text: '心拍数 (bpm)', color: '#fda4af', font: { size: 11, weight: 'bold' } },
          grid: { drawOnChartArea: false },
          ticks: { color: '#fda4af', font: { size: isCompact ? 10 : 11 }, callback: (v) => v + ' bpm' },
        };
      }

      elevSpeedModalChart = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          parsing: false,
          interaction: { mode: 'nearest', axis: 'x', intersect: false },
          scales,
          plugins: {
            legend: { display: false },
            tooltip: {
              padding: 12,
              titleFont: { size: 13, weight: 'bold' },
              bodyFont: { size: 12 },
              callbacks: {
                title: (items) => (items[0] ? series.tooltipTitles[items[0].dataIndex] : ''),
                label: (c) => {
                  if (c.datasetIndex !== 0) return null;
                  const i = c.dataIndex;
                  const ps = series.pacesSec[i];
                  const paceText = ps && ps > 0 ? `${_fmtPaceSec(ps)} /km (${(3600 / ps).toFixed(1)} km/h)` : '--';
                  const hrText = series.hrs[i] != null ? `${series.hrs[i]} bpm` : '--';
                  const g = series.grades[i];
                  let gradeStr = '';
                  if (g != null && !isNaN(g)) {
                    const sign = g > 0.2 ? '+' : '';
                    const tag = g >= 3 ? '🔺急登' : g >= 1 ? '↗上り' : g <= -3 ? '🔻急降下' : g <= -1 ? '↘下り' : '➡平坦';
                    gradeStr = ` (${sign}${g.toFixed(1)}% ${tag})`;
                  }
                  const gain = series.elevGains[i];
                  const loss = series.elevLosses[i];
                  const glStr = (gain != null && loss != null) ? ` [区間 ▲+${gain}m / ▼-${loss}m]` : '';
                  return [
                    `⛰️ 標高: ${series.elevs[i]} m${gradeStr}${glStr}`,
                    `⚡ ペース: ${paceText}`,
                    `🫀 心拍: ${hrText}`,
                  ];
                },
              },
            },
          },
        },
      });
    }

    function _openElevSpeedModal(payload) {
      const modal = document.getElementById('elev-speed-modal');
      if (!modal || !payload) return;
      elevSpeedModalPayload = payload;
      elevSpeedModalShowPace = false;
      elevSpeedModalShowHr = false;
      elevSpeedModalGranKm = 0;
      const titleEl = document.getElementById('elev-modal-title');
      const legendEl = document.getElementById('elev-modal-legend');
      if (titleEl) titleEl.textContent = payload.title;
      if (legendEl) legendEl.innerHTML = payload.legendHtml || '';
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => _renderElevSpeedModalChart());
    }

    function openRaceElevSpeedModalFromEl(el) {
      if (!el) return;
      openRaceElevSpeedModal(el.dataset.raceId, el.dataset.raceTitle);
    }

    function openRaceElevSpeedModal(raceId, raceTitle) {
      const dataEl = document.getElementById(`race-gps-data-${raceId}`);
      if (!dataEl) return;
      let data = null;
      try {
        data = JSON.parse(dataEl.textContent || '{}');
      } catch (e) {
        return;
      }
      const pts = (data && data.points) || [];
      if (pts.length < 2) return;

      const scale = _computeRaceScale(pts);
      const dists = pts.map((p) => Number(p[2]));
      const elevs = pts.map((p) => (p[5] != null ? Number(p[5]) : 0));
      const pacesSec = pts.map((p) => (p[3] ? Number(p[3]) : null));
      const hrs = pts.map((p) => (p[4] != null ? Number(p[4]) : null));

      _openElevSpeedModal({
        title: `⛰️ ${raceTitle || '大会コース'} — 標高プロファイル × 速度カラー`,
        legendHtml: `
          <span class="text-blue-400 font-bold">■ 遅い(上り: ${_fmtPaceSec(scale.pSlow)}/km〜)</span>
          <span>➔</span>
          <span class="text-green-400 font-bold">■ 中間(巡航: ${_fmtPaceSec(scale.pMid)}/km)</span>
          <span>➔</span>
          <span class="text-red-400 font-bold">■ 速い(下り・スパート: ${_fmtPaceSec(scale.pFast)}/km〜)</span>
        `,
        dists,
        elevs,
        pacesSec,
        hrs,
        colorMapper: (ps, alpha) => _paceSecToRgbaDynamic(ps || scale.pMid, scale, alpha),
      });
    }

    function openActivityElevSpeedModal() {
      if (window._currentActElevModalData) {
        _openElevSpeedModal(window._currentActElevModalData);
      }
    }

    function setElevModalGranularity(km) {
      elevSpeedModalGranKm = Number(km) || 0;
      _renderElevSpeedModalChart();
    }

    function toggleElevModalPace() {
      elevSpeedModalShowPace = !elevSpeedModalShowPace;
      _renderElevSpeedModalChart();
    }

    function toggleElevModalHr() {
      elevSpeedModalShowHr = !elevSpeedModalShowHr;
      _renderElevSpeedModalChart();
    }

    function closeElevSpeedModal() {
      const modal = document.getElementById('elev-speed-modal');
      if (!modal) return;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
      if (elevSpeedModalChart) {
        elevSpeedModalChart.destroy();
        elevSpeedModalChart = null;
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('elev-speed-modal');
        if (modal && !modal.classList.contains('hidden')) {
          closeElevSpeedModal();
        }
      }
    });

    // ページ初期ロード時のハッシュチェック & クエリパラメータチェック (?act=ID)
    function _initAppViewOnLoad() {
      filterSchedule('all');
      initRaceRadarCharts();
      const urlParams = new URLSearchParams(window.location.search);
      const actParam = urlParams.get('act') || urlParams.get('id');
      const hash = window.location.hash.replace('#', '');

      if (actParam) {
        const actId = parseInt(actParam);
        if (!isNaN(actId)) {
          selectActivity(actId);
        }
      }

      if (['cockpit', 'activity', 'trends', 'schedule', 'races', 'all'].includes(hash)) {
        switchView(hash);
      } else if (actParam) {
        switchView('activity');
      } else {
        switchView('cockpit');
      }
    }
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', _initAppViewOnLoad);
    } else {
      _initAppViewOnLoad();
    }
