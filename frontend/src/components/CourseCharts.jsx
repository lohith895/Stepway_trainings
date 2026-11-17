import React from 'react';
import { BROCHURE_TOTALS, COURSE_MODULES } from '../config/siteConfig';

export default function CourseCharts() {
  const maxModuleHours = Math.max(
    ...COURSE_MODULES.map((m) =>
      m.classHours !== null && m.practiceHours !== null ? m.classHours + m.practiceHours : 0
    )
  );

  const classPct = ((BROCHURE_TOTALS.classHours / BROCHURE_TOTALS.totalHours) * 100).toFixed(1);
  const practicePct = ((BROCHURE_TOTALS.practiceHours / BROCHURE_TOTALS.totalHours) * 100).toFixed(1);

  return (
    <div className="sw-charts-grid">
      {/* Compact Split Visual: 192 Class Hours vs 346 Practice Hours */}
      <div className="sw-chart-card sw-split-card" aria-labelledby="split-chart-title">
        <div className="sw-chart-header">
          <h3 id="split-chart-title" className="sw-chart-title">
            Class vs. Practice Hours Split
          </h3>
          <span className="sw-chart-badge">Brochure Total: {BROCHURE_TOTALS.totalHours} hours</span>
        </div>

        <p className="sw-chart-subtitle">
          Published brochure totals: {BROCHURE_TOTALS.classHours} class hours and{' '}
          {BROCHURE_TOTALS.practiceHours} practice hours ({BROCHURE_TOTALS.totalHours} hours overall).
        </p>

        {/* Accessible Horizontal Stacked Split Bar */}
        <div
          className="sw-split-bar-track"
          role="img"
          aria-label={`Brochure total hours split: ${BROCHURE_TOTALS.classHours} class hours (${classPct}%) and ${BROCHURE_TOTALS.practiceHours} practice hours (${practicePct}%) out of ${BROCHURE_TOTALS.totalHours} total hours.`}
        >
          <div
            className="sw-split-bar-class"
            style={{ width: `${classPct}%` }}
            title={`Class Hours: ${BROCHURE_TOTALS.classHours} hours (${classPct}%)`}
          >
            <span>{BROCHURE_TOTALS.classHours} hrs</span>
          </div>
          <div
            className="sw-split-bar-practice"
            style={{ width: `${practicePct}%` }}
            title={`Practice Hours: ${BROCHURE_TOTALS.practiceHours} hours (${practicePct}%)`}
          >
            <span>{BROCHURE_TOTALS.practiceHours} hrs</span>
          </div>
        </div>

        <div className="sw-split-metrics">
          <div className="sw-split-metric-box">
            <span className="sw-legend-swatch sw-swatch-class" aria-hidden="true" />
            <div>
              <div className="sw-metric-val">{BROCHURE_TOTALS.classHours} hours</div>
              <div className="sw-metric-lbl">Class hours ({classPct}%)</div>
            </div>
          </div>
          <div className="sw-split-metric-box">
            <span className="sw-legend-swatch sw-swatch-practice" aria-hidden="true" />
            <div>
              <div className="sw-metric-val">{BROCHURE_TOTALS.practiceHours} hours</div>
              <div className="sw-metric-lbl">Practice hours ({practicePct}%)</div>
            </div>
          </div>
          <div className="sw-split-metric-box sw-metric-total">
            <div>
              <div className="sw-metric-val">{BROCHURE_TOTALS.totalHours} hours</div>
              <div className="sw-metric-lbl">Overall total (brochure-stated)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Schedule Table + Inline Stacked Bar Chart (Stepway Style) */}
      <div className="sw-table-card sw-unified-schedule-card">
        <div className="sw-table-scroll">
          <table className="sw-unified-table">
            <caption className="sr-only">
              Published course schedule showing module number, module name, class hours, practice
              hours, duration stated in brochure, and proportional class vs practice hours bar
            </caption>
            <thead>
              <tr>
                <th scope="col" className="sw-col-no">
                  No.
                </th>
                <th scope="col" className="sw-col-mod">
                  Module
                </th>
                <th scope="col" className="num sw-col-hrs">
                  Class hrs
                </th>
                <th scope="col" className="num sw-col-hrs">
                  Practice hrs
                </th>
                <th scope="col" className="sw-col-dur">
                  Duration
                </th>
                <th scope="col" className="sw-col-chart">
                  <div className="sw-inline-legend">
                    <span className="sw-legend-item">
                      <span className="sw-legend-swatch sw-swatch-class" aria-hidden="true" />
                      <span>Class</span>
                    </span>
                    <span className="sw-legend-item">
                      <span className="sw-legend-swatch sw-swatch-practice" aria-hidden="true" />
                      <span>Practice</span>
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {COURSE_MODULES.map((mod) => {
                const hasHours = mod.classHours !== null && mod.practiceHours !== null;
                const total = hasHours ? mod.classHours + mod.practiceHours : null;
                const classWidthPct = hasHours ? (mod.classHours / maxModuleHours) * 100 : 0;
                const practiceWidthPct = hasHours ? (mod.practiceHours / maxModuleHours) * 100 : 0;

                return (
                  <tr key={mod.number}>
                    <td className="sw-col-no">
                      <span className="sw-row-num-badge">{mod.number}</span>
                    </td>
                    <td className="sw-td-module">{mod.scheduleTitle}</td>
                    <td className="num sw-td-num">
                      {mod.classHours !== null ? (
                        mod.classHours
                      ) : (
                        <span className="sw-not-stated-text">Not stated</span>
                      )}
                    </td>
                    <td className="num sw-td-num">
                      {mod.practiceHours !== null ? (
                        mod.practiceHours
                      ) : (
                        <span className="sw-not-stated-text">Not stated</span>
                      )}
                    </td>
                    <td className="sw-td-dur">{mod.duration}</td>
                    <td className="sw-col-chart">
                      {hasHours ? (
                        <div
                          className="sw-inline-bar-wrap"
                          role="img"
                          aria-label={`${mod.scheduleTitle}: ${mod.classHours} class hours and ${mod.practiceHours} practice hours (${total} hours total)`}
                        >
                          <div
                            className="sw-inline-bar-class"
                            style={{ width: `${classWidthPct}%` }}
                            title={`Class: ${mod.classHours} hrs`}
                          />
                          <div
                            className="sw-inline-bar-practice"
                            style={{ width: `${practiceWidthPct}%` }}
                            title={`Practice: ${mod.practiceHours} hrs`}
                          />
                        </div>
                      ) : (
                        <span className="sw-not-stated-pill">Not stated</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="sw-unified-total-row">
                <td />
                <th scope="row" className="sw-total-label">
                  Total
                </th>
                <td className="num sw-total-num">{BROCHURE_TOTALS.classHours}</td>
                <td className="num sw-total-num">{BROCHURE_TOTALS.practiceHours}</td>
                <td className="sw-total-dur">3 months + online</td>
                <td className="sw-total-overall">{BROCHURE_TOTALS.totalHours} hrs in all</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="sw-table-footnote">
          Note: Day ranges and durations are preserved exactly as published in the Stepway Trainings
          brochure. Modules without stated hours are marked &ldquo;Not stated&rdquo; and are not
          treated as zero. Totals reflect the brochure-provided figures of{' '}
          {BROCHURE_TOTALS.classHours} class hours, {BROCHURE_TOTALS.practiceHours} practice hours,
          and {BROCHURE_TOTALS.totalHours} hours overall.
        </p>
      </div>
    </div>
  );
}
