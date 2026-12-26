
import React, { useEffect, useState } from 'react';

export default function ClassifiedIntro({ onFinish }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage(1), 900),
      setTimeout(() => setStage(2), 2400),
      setTimeout(() => setStage(3), 3900),
      setTimeout(() => onFinish?.(), 5500),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onFinish]);

  return (
    <div className={`classified-screen stage-${stage}`}>
      <style>{`
        .classified-screen {
          position: fixed;
          inset: 0;
          z-index: 999999;
          background: #020204;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          perspective: 1200px;
          color: white;
          font-family: Arial, sans-serif;
          animation: screenIn 1s ease both;
        }

        .classified-screen::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse at center,
              rgba(130, 15, 25, .16), transparent 65%);
        }

        .classified-file {
          position: relative;
          width: min(390px, 85vw);
          min-height: 490px;
          padding: 34px 25px;
          box-sizing: border-box;
          border: 1px solid #45464b;
          background:
            linear-gradient(145deg, #24252a, #090a0e 55%, #17181d);
          box-shadow:
            0 0 50px #000,
            0 0 35px rgba(160, 15, 28, .13),
            inset 0 0 35px rgba(255,255,255,.025);
          text-align: center;
          transform: rotateX(12deg) translateY(40px);
          opacity: 0;
          animation: fileAppear 1.2s .3s ease forwards;
        }

        .classified-file::before {
          content: "";
          position: absolute;
          inset: 8px;
          border: 1px solid rgba(190,190,200,.12);
          pointer-events: none;
        }

        .classified-logo {
          font-size: 82px;
          font-weight: 1000;
          letter-spacing: 12px;
          margin: 35px 0 8px;
          background: linear-gradient(
            120deg, #fff 5%, #777 35%,
            #eee 55%, #a71927 85%, #eee
          );
          background-clip: text;
          -webkit-background-clip: text;
          color: transparent;
          filter: drop-shadow(0 5px 12px #000);
        }

        .classified-sub {
          font-size: 10px;
          letter-spacing: 5px;
          color: #a5a5aa;
        }

        .classified-stamp {
          display: inline-block;
          margin-top: 48px;
          padding: 12px 25px;
          border: 2px solid #a91c2a;
          color: #d52c3c;
          font-size: 24px;
          font-weight: 900;
          letter-spacing: 5px;
          transform: rotate(-8deg) scale(1.3);
          opacity: 0;
          transition: .7s ease;
          text-shadow: 0 0 12px #7d101c;
          box-shadow: 0 0 18px rgba(160,20,30,.12);
        }

        .stage-1 .classified-stamp,
        .stage-2 .classified-stamp {
          opacity: 1;
          transform: rotate(-8deg) scale(1);
        }

        .classified-info {
          margin-top: 45px;
          color: #777;
          font-size: 9px;
          letter-spacing: 3px;
          line-height: 2.2;
        }

        .classified-line {
          height: 2px;
          margin: 22px 0;
          background: linear-gradient(
            90deg, transparent, #9f1c29, transparent
          );
        }

        .classified-status {
          color: #b4b4b9;
          font-size: 10px;
          letter-spacing: 3px;
          animation: blink 1s infinite;
        }

        .classified-file::after {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            110deg, transparent 35%,
            rgba(255,255,255,.12) 50%,
            transparent 65%
          );
          transform: translateX(-120%);
          animation: shine 2.5s 1s infinite;
          pointer-events: none;
        }

        .stage-2 .classified-file {
          animation: fileOpen 1.5s ease forwards;
        }

        .stage-3 {
          animation: reveal 1.5s ease forwards;
          pointer-events: none;
        }

        @keyframes fileAppear {
          to {
            opacity: 1;
            transform: rotateX(0) translateY(0);
          }
        }

        @keyframes shine {
          to { transform: translateX(120%); }
        }

        @keyframes blink {
          50% { opacity: .35; }
        }

        @keyframes fileOpen {
          0% { transform: scale(1) rotateY(0); opacity: 1; }
          45% { transform: scale(1.12) rotateY(-12deg); }
          100% {
            transform: scale(1.8) rotateY(-28deg) translateY(-100px);
            opacity: 0;
          }
        }

        @keyframes reveal {
          to {
            opacity: 0;
            transform: scale(1.15);
            visibility: hidden;
          }
        }

        @keyframes screenIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @media (max-width: 480px) {
          .classified-file {
            min-height: 440px;
          }
          .classified-logo {
            font-size: 65px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .classified-file,
          .classified-screen {
            animation-duration: .01ms;
          }
        }
      `}</style>

      <div className="classified-file">
        <div className="classified-sub">
          MIX INTELLIGENCE DIVISION
        </div>

        <div className="classified-logo">MIX</div>

        <div className="classified-sub">
          SPECIAL OPERATIONS
        </div>

        <div className="classified-stamp">
          CLASSIFIED
        </div>

        <div className="classified-info">
          TOP SECRET DOCUMENT
          <div className="classified-line" />
          AUTHORIZED PERSONNEL ONLY
          <br />
          SECURITY CLEARANCE REQUIRED
        </div>

        <div className="classified-line" />

        <div className="classified-status">
          {stage < 2
            ? 'DECRYPTING CLASSIFIED FILE...'
            : 'ACCESS GRANTED'}
        </div>
      </div>
    </div>
  );
}
