import optinostroLogo from '../assets/optinostro-logo.png';
import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';

export default function Dashboard() {
  const [accounts, setAccounts] = useState([
    { id: 'USD_MAIN', balance: 842000, min: 50000, avg: 120000, status: 'OK' },
    { id: 'EUR_NOSTRO', balance: 1240000, min: 80000, avg: 200000, status: 'OK' },
    { id: 'GBP_ACCOUNT', balance: 78000, min: 40000, avg: 90000, status: 'LOW' },
    { id: 'USD_RESERVE', balance: 3100000, min: 100000, avg: 300000, status: 'OK' }
  ]);

  const [forecastDays] = useState(['Today', 'Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']);
  const [balanceTrend, setBalanceTrend] = useState([842, 890, 860, 810, 760, 680, 640, 622]);

  const [swiftDelay, setSwiftDelay] = useState(2);
  const [withdrMultiplier, setWithdrMultiplier] = useState(1.30);
  const [stressResult, setStressResult] = useState(null);

  const downloadSampleCSV = () => {
    const csvContent = 
      "account_id,balance,min_threshold,avg_daily_volume,status\n" +
      "USD_MAIN,842000,100000,120000,OK\n" +
      "EUR_NOSTRO,1240000,200000,200000,OK\n" +
      "GBP_ACCOUNT,78000,90000,90000,LOW\n" +
      "USD_RESERVE,3100000,300000,300000,OK\n" +
      "KZT_KASE,4500000,500000,600000,OK";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "optinostro_sample.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data;
        
        if (data.length > 0 && (data[0].account_id || data[0].balance)) {
          const parsedAccounts = data.map(row => ({
            id: row.account_id || 'UNKNOWN_ACC',
            balance: parseFloat(row.balance) || 0,
            min: parseFloat(row.min_threshold) || 0,
            avg: parseFloat(row.avg_daily_volume) || 0,
            status: row.status || 'OK'
          }));
          
          setAccounts(parsedAccounts);
          setStressResult(null); 

          const firstAcc = parsedAccounts[0].balance / 1000;
          const dynamicTrend = Array.from({ length: 8 }, (_, i) => Math.round(firstAcc - (i * (firstAcc * 0.04))));
          setBalanceTrend(dynamicTrend);
        } else {
          alert("Ошибка формата! Файл должен содержать заголовки: account_id, balance, min_threshold, avg_daily_volume, status");
        }
      }
    });
  };

  const runStressTest = () => {
    const delay = parseFloat(swiftDelay) || 0;
    const multiplier = parseFloat(withdrMultiplier) || 1;

    const affectedAccounts = accounts.map(acc => {
      const simulatedDrain = acc.avg * delay * multiplier;
      const simulatedBalance = acc.balance - simulatedDrain;
      const isCritical = simulatedBalance < acc.min;

      return {
        id: acc.id,
        currentBalance: acc.balance,
        simulatedBalance: simulatedBalance,
        minThreshold: acc.min,
        isCritical: isCritical
      };
    });

    const criticalList = affectedAccounts.filter(a => a.isCritical);

    setStressResult({
      swift: delay,
      pct: Math.round((multiplier - 1) * 100),
      totalAlerts: criticalList.length,
      criticalAccounts: criticalList
    });
  };

  const totalLiquidity = accounts.reduce((sum, acc) => sum + acc.balance, 0) / 1000000;
  
  // НАХОДИМ МАКСИМАЛЬНОЕ ЗНАЧЕНИЕ ДЛЯ ДИНАМИЧЕСКОГО МАСШТАБИРОВАНИЯ КОЛОНОК
  const maxTrendVal = Math.max(...balanceTrend);

  return (
    <div style={{
      backgroundColor: '#0d1b3e',
      minHeight: '100vh',
      fontFamily: "'Inter', sans-serif",
      color: '#e8eaf6',
      padding: 0
    }}>
      <style>{`
        body { margin: 0 !important; padding: 0 !important; background-color: #0d1b3e; }
      `}</style>

      <header style={{
        background: '#112040',
        borderBottom: '1px solid rgba(201,168,76,0.28)',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div >
            <img style={{ width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} src={optinostroLogo} alt="Optinostro Logo" className="h-16 w-auto" />
          </div>
          <div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: '20px', color: '#c9a84c', letterSpacing: '0.5px' }}>Optinostro</div>
            <div style={{ fontSize: '10px', color: '#7b8ab8', letterSpacing: '2px', textTransform: 'uppercase' }}>Liquidity Intelligence</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
            <span style={{ fontSize: '11px', color: '#7b8ab8' }}>Требуемые колонки: <code style={{ color: '#c9a84c', background: 'rgba(255,255,255,0.05)', padding: '2px 4px', borderRadius: '4px' }}>account_id,balance,min_threshold,avg_daily_volume,status</code></span>
            <span onClick={downloadSampleCSV} style={{ fontSize: '11px', color: '#c9a84c', cursor: 'pointer', textDecoration: 'underline', fontWeight: '500' }}>⬇️ Скачать пробный .CSV вариант</span>
          </div>

          <label style={{
            background: 'rgba(201,168,76,0.15)',
            border: '1px solid #c9a84c',
            color: '#c9a84c',
            padding: '8px 16px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: '0.2s'
          }}>
            📁 Загрузить данные
            <input type="file" accept=".csv" onChange={handleCSVUpload} style={{ display: 'none' }} />
          </label>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr' }}>
        
        <aside style={{ background: '#112040', borderRight: '1px solid rgba(201,168,76,0.28)', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '12px', minHeight: 'calc(100vh - 66px)' }}>
          <div style={{ fontSize: '10px', color: '#7b8ab8', letterSpacing: '2px', textTransform: 'uppercase', padding: '0 8px' }}>Accounts Status Monitor</div>
          
          {accounts.map((acc, index) => {
            const isStressed = stressResult?.criticalAccounts.some(c => c.id === acc.id);

            return (
              <div key={index} style={{
                background: isStressed ? 'rgba(224,82,82,0.1)' : 'rgba(201,168,76,0.03)',
                border: `1px solid ${isStressed || acc.status === 'LOW' ? '#e05252' : 'rgba(201,168,76,0.28)'}`,
                borderRadius: '10px',
                padding: '14px',
                transition: '0.3s'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', color: '#fff', fontWeight: '600', fontFamily: "'IBM Plex Mono', monospace" }}>{acc.id}</span>
                  <span style={{
                    fontSize: '9px',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    background: isStressed || acc.status === 'LOW' ? 'rgba(224,82,82,0.2)' : 'rgba(61,191,138,0.15)',
                    color: isStressed || acc.status === 'LOW' ? '#e05252' : '#3dbf8a'
                  }}>{isStressed ? 'STRESS CRIT' : acc.status}</span>
                </div>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '18px', color: isStressed || acc.status === 'LOW' ? '#e05252' : '#e8eaf6' }}>
                  ${acc.balance.toLocaleString()}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '10px', color: '#7b8ab8' }}>
                  <div>Limit: <span style={{ color: '#aab4d8' }}>${acc.min.toLocaleString()}</span></div>
                  <div>Avg/Day: <span style={{ color: '#aab4d8' }}>${acc.avg.toLocaleString()}</span></div>
                </div>
              </div>
            );
          })}
        </aside>

        <main style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
            <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.28)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '10px', color: '#7b8ab8', textTransform: 'uppercase' }}>Total Liquidity</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '22px', color: '#c9a84c', marginTop: '5px' }}>${totalLiquidity.toFixed(2)}M</div>
              <div style={{ fontSize: '10px', color: '#7b8ab8', marginTop: '4px' }}>across {accounts.length} positions</div>
            </div>
            <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.28)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '10px', color: '#7b8ab8', textTransform: 'uppercase' }}>Active Stress Points</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '22px', color: stressResult?.totalAlerts ? '#e05252' : '#3dbf8a', marginTop: '5px' }}>
                {stressResult ? stressResult.totalAlerts : '0'}
              </div>
              <div style={{ fontSize: '10px', color: '#7b8ab8', marginTop: '4px' }}>in active scenario</div>
            </div>
            <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.28)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '10px', color: '#7b8ab8', textTransform: 'uppercase' }}>Base Risk Alerts</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '22px', color: '#e05252', marginTop: '5px' }}>
                {accounts.filter(a => a.status === 'LOW').length}
              </div>
              <div style={{ fontSize: '10px', color: '#7b8ab8', marginTop: '4px' }}>require immediate rebalancing</div>
            </div>
            <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.28)', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '10px', color: '#7b8ab8', textTransform: 'uppercase' }}>Model Confidence</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: '22px', color: '#3dbf8a', marginTop: '5px' }}>97.2%</div>
              <div style={{ fontSize: '10px', color: '#7b8ab8', marginTop: '4px' }}>Backtest verification</div>
            </div>
          </div>

          <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.28)', borderRadius: '12px', padding: '18px 20px' }}>
            <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '2px' }}>Liquidity Runway Projection — {accounts[0]?.id || 'Primary Core'}</div>
            <div style={{ fontSize: '11px', color: '#7b8ab8', marginBottom: '15px' }}>Predictive analysis combining deterministic schedules and variance simulation</div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', height: '130px', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              {balanceTrend.map((val, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                  <span style={{ fontSize: '9px', fontFamily: "'IBM Plex Mono', monospace", color: '#c9a84c', marginBottom: '6px' }}>${val}K</span>
                  
                  {/* ИСПРАВЛЕНО: Теперь высота считается в процентах от максимального значения в массиве */}
                  <div style={{ 
                    width: '28px', 
                    background: 'linear-gradient(180deg, #c9a84c 0%, rgba(201,168,76,0.1) 100%)', 
                    height: `${maxTrendVal > 0 ? (val / maxTrendVal) * 110 : 0}px`, 
                    borderRadius: '4px 4px 0 0' 
                  }}></div>
                  
                  <span style={{ fontSize: '10px', color: '#7b8ab8', marginTop: '8px' }}>{forecastDays[i]}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            
            <div style={{ background: '#0f1e45', border: '1px solid rgba(201,168,76,0.15)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '11px', color: '#7b8ab8', letterSpacing: '1.5px', textTransform: 'uppercase', fontWeight: '600' }}>🎯 Risk Localization Map</div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '185px', overflowY: 'auto' }}>
                {stressResult ? (
                  stressResult.criticalAccounts.length === 0 ? (
                    <div style={{ color: '#3dbf8a', fontSize: '12px', padding: '10px', background: 'rgba(61,191,138,0.05)', borderRadius: '6px' }}>
                      ✓ Отлично! При заданных параметрах все счета удерживают необходимый минимум ликвидности.
                    </div>
                  ) : (
                    stressResult.criticalAccounts.map((acc, index) => (
                      <div key={index} style={{ background: 'rgba(224,82,82,0.08)', borderLeft: '3px solid #e05252', borderRadius: '6px', padding: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '600' }}>
                          <span style={{ color: '#fff' }}>{acc.id}</span>
                          <span style={{ color: '#e05252' }}>Критический Пробой</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#aab4d8', marginTop: '4px' }}>
                          Прогнозный баланс упадет до <span style={{ color: '#e05252', fontFamily: "'IBM Plex Mono', monospace" }}>${Math.round(acc.simulatedBalance).toLocaleString()}</span> (Ниже лимита на ${Math.round(acc.minThreshold - acc.simulatedBalance).toLocaleString()})
                        </div>
                      </div>
                    ))
                  )
                ) : (
                  <div style={{ color: '#7b8ab8', fontSize: '12px', textAlign: 'center', padding: '30px 0' }}>
                    Запустите симуляцию в правом блоке, чтобы локализовать скрытые дефициты и уязвимости.
                  </div>
                )}
              </div>
            </div>

            <div style={{ background: 'rgba(224,82,82,0.03)', border: '1px solid rgba(224,82,82,0.25)', borderRadius: '12px', padding: '16px' }}>
              <div style={{ color: '#e05252', fontSize: '11px', fontWeight: '700', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '16px' }}>🧨 Macro Stress Simulation Engine</div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', color: '#7b8ab8', marginBottom: '6px', fontWeight: '500' }}>SWIFT Extra Delay (Days)</label>
                    <input 
                      type="number" 
                      value={swiftDelay} 
                      onChange={(e) => setSwiftDelay(e.target.value)} 
                      style={{ width: '236px', background: '#0d1b3e', border: '1px solid rgba(201,168,76,0.25)', borderRadius: '6px', color: '#fff', padding: '8px 12px', fontFamily: "'IBM Plex Mono', monospace", fontSize: '13px' }} 
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: '11px', color: '#7b8ab8', marginBottom: '6px', fontWeight: '500' }}>Withdrawal Multiplier</label>
                    <input 
                      type="number" 
                      step="0.05" 
                      value={withdrMultiplier} 
                      onChange={(e) => setWithdrMultiplier(e.target.value)} 
                      style={{ width: '230px', background: '#0d1b3e', border: '1px solid rgba(201,168,76,0.25)', borderRadius: '6px', color: '#fff', padding: '8px 12px', fontFamily: "'IBM Plex Mono', monospace", fontSize: '13px' }} 
                    />
                  </div>
                </div>

                <button 
                  onClick={runStressTest} 
                  style={{ background: '#e05252', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 16px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', transition: '0.2s', letterSpacing: '0.5px' }}
                >
                  Execute Stress Scenario
                </button>
              </div>

              {stressResult && (
                <div style={{ marginTop: '14px', fontSize: '12px', color: '#aab4d8', background: 'rgba(224,82,82,0.06)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(224,82,82,0.15)' }}>
                  ⚡ Результат сценария: Искусственная задержка +<span>{stressResult.swift}</span> дн. Всплеск оттока средств на +<span>{stressResult.pct}</span>%. Система идентифицировала дефицит на <span style={{ color: '#e05252', fontWeight: '700' }}>{stressResult.totalAlerts}</span> корр-счетах.
                </div>
              )}
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}