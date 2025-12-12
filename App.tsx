import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, CheckCircle, AlertCircle, Loader2, BookOpen, ChevronRight, 
  Award, RefreshCw, LayoutTemplate 
} from 'lucide-react';
import { LEVEL_DATA } from './constants';
import { analyzeResponse } from './services/geminiService';
import { LevelKey, Step } from './types';

// Helper function to render the Markdown table and lists cleanly
const MarkdownRenderer: React.FC<{ content: string; level: LevelKey }> = ({ content, level }) => {
  const lines = content.split('\n');

  return (
    <div className="prose prose-green max-w-none">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-2" />;

        // Header 2 (## Title)
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={index} className="text-2xl font-bold mt-10 mb-6 text-gray-800 border-b pb-3 flex items-center">
              <ChevronRight className="w-6 h-6 text-green-500 mr-2"/>
              {trimmed.replace('## ', '')}
            </h2>
          );
        }

        // Header 3 (### Subtitle)
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={index} className="text-xl font-bold mt-8 mb-4 text-green-800 bg-green-50 inline-block px-3 py-1 rounded-md">
              {trimmed.replace('### ', '')}
            </h3>
          );
        }

        // Table Rows (| ... |)
        if (trimmed.includes('|')) {
          if (trimmed.includes('---')) return null; // Skip separator
          
          const cells = trimmed.split('|').filter(c => c.trim() !== '');
          if (cells.length < 2) return null;

          // Simple heuristic to detect the Header row
          const isHeader = index < 15 && (
             trimmed.includes('핵심 역량') || 
             trimmed.includes('멋진 능력') || 
             trimmed.includes('별점') || 
             trimmed.includes('점수')
          );

          if (isHeader) {
            return (
              <div key={index} className="hidden md:grid grid-cols-12 gap-4 p-4 rounded-t-lg bg-gray-800 text-white font-bold mb-2">
                <div className="col-span-2 md:col-span-3 lg:col-span-2">{cells[0]?.trim()}</div>
                <div className="col-span-2 text-center">{cells[1]?.trim()}</div>
                <div className="col-span-8 md:col-span-7 lg:col-span-8">{cells[2]?.trim()}</div>
              </div>
            );
          }

          // Data Row
          return (
            <div key={index} className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 p-4 rounded-lg mb-2 bg-white border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              {/* Mobile View Label for Cell 1 */}
              <div className="md:col-span-3 lg:col-span-2 font-bold text-gray-800 flex items-center text-lg md:text-base mb-1 md:mb-0">
                 <span dangerouslySetInnerHTML={{ __html: cells[0]?.trim().replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
              </div>
              
              {/* Score Badge */}
              <div className="md:col-span-2 flex items-center md:justify-center mb-2 md:mb-0">
                <div className={`px-3 py-1.5 rounded-full inline-block text-sm font-bold border ${level === 'elementary' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' : 'bg-green-50 text-green-800 border-green-100'}`}>
                  {cells[1]?.trim()}
                </div>
              </div>

              {/* Feedback Text */}
              <div className="md:col-span-7 lg:col-span-8 text-sm leading-relaxed text-gray-600 bg-gray-50 md:bg-transparent p-3 md:p-0 rounded-md">
                <span dangerouslySetInnerHTML={{ __html: cells[2]?.trim().replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
              </div>
            </div>
          );
        }

        // List Item (* Item)
        if (trimmed.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start mb-2 ml-2">
              <div className={`w-1.5 h-1.5 rounded-full mt-2 mr-3 flex-shrink-0 ${level === 'elementary' ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
              <span className="text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: trimmed.replace('* ', '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
            </div>
          );
        }

        // Standard Paragraph
        return (
          <p key={index} className="mb-2 text-gray-700 leading-relaxed" dangerouslySetInnerHTML={{ __html: trimmed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
        );
      })}
    </div>
  );
};

export default function App() {
  const [level, setLevel] = useState<LevelKey>('high');
  const [step, setStep] = useState<Step>('input');
  const [userAnswer, setUserAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Auto-resize textarea
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [userAnswer]);

  const handleAnalyze = async () => {
    if (userAnswer.trim().length < 30) {
      setError('내용이 너무 짧아요. 조금 더 구체적으로 적어주세요. (최소 30자)');
      return;
    }

    setStep('loading');
    setError('');

    try {
      const result = await analyzeResponse(userAnswer, LEVEL_DATA[level].systemPrompt);
      setEvaluation(result);
      setStep('result');
    } catch (err: any) {
      console.error(err);
      setError(err.message || '오류가 발생했습니다.');
      setStep('input');
    }
  };

  const handleReset = () => {
    setUserAnswer('');
    setEvaluation(null);
    setStep('input');
    setError('');
  };

  const currentScenario = LEVEL_DATA[level].scenario;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm shrink-0">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <LayoutTemplate className="w-6 h-6 text-green-600" />
            <span className="font-bold text-lg md:text-xl text-gray-800 truncate">지속가능성 핵심역량 시나리오 테스트</span>
          </div>
          {step === 'result' && (
             <button onClick={handleReset} className="text-sm text-gray-500 hover:text-green-600 flex items-center whitespace-nowrap transition-colors">
               <RefreshCw className="w-4 h-4 mr-1"/> 처음으로
             </button>
          )}
        </div>
      </header>

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 py-6 md:py-8">
        
        {/* Step 1: Input (Combined View) */}
        {step === 'input' && (
          <div className="flex flex-col lg:flex-row gap-6 animate-fade-in h-full">
            
            {/* Left Column: Scenario (Sticky on Desktop) */}
            <div className="lg:w-5/12 xl:w-1/3 flex flex-col gap-4">
                
                {/* Level Selector */}
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
                  <h3 className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wider">대상 선택 (Level)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.entries(LEVEL_DATA) as [LevelKey, typeof LEVEL_DATA[LevelKey]][]).map(([key, data]) => (
                      <button
                        key={key}
                        onClick={() => setLevel(key)}
                        className={`flex items-center justify-center p-2 rounded-lg text-sm font-medium transition-all duration-200 border ${
                          level === key 
                            ? 'bg-green-600 text-white border-green-600 shadow-md transform scale-105' 
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <span className="mr-1.5">{data.icon}</span>
                        {data.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scenario Content */}
                <div className={`bg-white rounded-xl shadow-sm border-l-4 overflow-hidden sticky top-24 transition-colors duration-300 ${level === 'elementary' ? 'border-yellow-400' : level === 'middle' ? 'border-blue-400' : level === 'high' ? 'border-green-500' : level === 'university' ? 'border-purple-500' : 'border-gray-500'}`}>
                  <div className={`p-4 border-b ${LEVEL_DATA[level].color.replace('text-', 'border-').split(' ')[2] || 'border-gray-100'} ${LEVEL_DATA[level].color.split(' ')[0]}`}>
                     <h2 className={`text-lg font-bold flex items-center ${LEVEL_DATA[level].color.split(' ')[1]}`}>
                        <BookOpen className="w-5 h-5 mr-2" /> 
                        {LEVEL_DATA[level].label}용 시나리오
                     </h2>
                  </div>
                  <div className="p-5 space-y-6 max-h-[50vh] lg:max-h-[calc(100vh-20rem)] overflow-y-auto custom-scrollbar">
                    <div>
                      <h3 className="flex items-center text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                        <CheckCircle className="w-4 h-4 mr-1.5 text-gray-400" /> 배경
                      </h3>
                      <p className="text-gray-700 text-sm leading-relaxed">{currentScenario.background}</p>
                    </div>

                    <div>
                      <h3 className="flex items-center text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                        <CheckCircle className="w-4 h-4 mr-1.5 text-gray-400" /> 문제 상황
                      </h3>
                      <ul className="list-disc list-outside ml-4 text-gray-700 text-sm space-y-1">
                        {currentScenario.problem.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="flex items-center text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">
                        <CheckCircle className="w-4 h-4 mr-1.5 text-gray-400" /> 과제 (요구 사항)
                      </h3>
                      <div className={`rounded-lg p-3 bg-opacity-50 ${LEVEL_DATA[level].color.split(' ')[0]}`}>
                        <ol className="list-decimal list-outside ml-4 space-y-2 text-sm text-gray-800">
                          {currentScenario.requirements.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                </div>
            </div>

            {/* Right Column: Input Form */}
            <div className="lg:w-7/12 xl:w-2/3 flex flex-col">
              <div className="bg-blue-50 p-4 rounded-lg flex items-start mb-4 border border-blue-100">
                <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                <div className="text-sm text-blue-800">
                  <p className="font-bold mb-1">작성 팁 ({LEVEL_DATA[level].label})</p>
                  <p>
                    {level === 'elementary' 
                      ? "친구에게 이야기하듯이 편하게 적어보세요. 솔직하고 재미있는 생각이 좋아요!" 
                      : level === 'middle'
                      ? "문제점과 해결책을 또박또박 연결해서 적어보세요. 구체적일수록 좋아요."
                      : "단순 나열보다는 이해관계자 간의 갈등 조정(Trade-off), 구체적 실행 계획, 멘탈 관리 방안을 포함하세요."}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-5 md:p-6 flex-grow flex flex-col transition-all">
                <label className="block text-lg font-bold text-gray-800 mb-3 flex items-center">
                  나의 프로젝트 계획서
                  <span className={`ml-2 text-xs font-normal px-2 py-0.5 rounded-full ${LEVEL_DATA[level].color}`}>
                    {LEVEL_DATA[level].label} 모드
                  </span>
                </label>
                <textarea
                  ref={textareaRef}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder={
                    level === 'elementary' ? "여기에 적어주세요!\n1. 5년 뒤 학교는 어떨까요?\n2. 어떻게 양보하면 좋을까요?\n3. 어떤 작전을 쓸까요?" :
                    level === 'university' ? "여기에 프로젝트 계획을 작성하세요.\n(영향 분석, 갈등 조정, 구체적 실행 전략, 팀 운영 방안 포함)" :
                    "왼쪽의 시나리오를 읽고 여기에 계획을 작성하세요.\n(문제 분석, 윤리적 해결책, 실행 전략, 팀 관리 방안 포함)"
                  }
                  className="w-full flex-grow min-h-[300px] p-4 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none resize-none text-gray-700 leading-relaxed text-base"
                />
                
                <div className="mt-4 border-t pt-4">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
                        <span className={`text-sm font-medium ${userAnswer.length < 30 ? 'text-orange-500' : 'text-green-600'}`}>
                        {userAnswer.length}자 작성됨 {userAnswer.length < 30 && '(최소 30자 필요)'}
                        </span>
                        
                        <button 
                            onClick={handleAnalyze}
                            disabled={userAnswer.length < 30}
                            className={`w-full sm:w-auto text-white text-base font-bold py-3 px-8 rounded-lg shadow-md transition-all flex items-center justify-center disabled:bg-gray-300 disabled:cursor-not-allowed
                              ${level === 'elementary' ? 'bg-yellow-500 hover:bg-yellow-600' : 
                                level === 'middle' ? 'bg-blue-600 hover:bg-blue-700' :
                                level === 'university' ? 'bg-purple-600 hover:bg-purple-700' :
                                'bg-green-600 hover:bg-green-700'
                              }`}
                        >
                            <Send className="w-4 h-4 mr-2" /> 
                            {level === 'elementary' ? '선생님께 보여드리기' : '제출 및 AI 피드백'}
                        </button>
                    </div>
                    {error && <p className="text-red-500 text-sm font-medium mt-2 text-center sm:text-right">{error}</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Loading */}
        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center py-24 animate-fade-in text-center px-4">
            <div className="relative">
                <div className={`absolute inset-0 rounded-full animate-ping opacity-25 ${level === 'elementary' ? 'bg-yellow-400' : 'bg-green-200'}`}></div>
                <Loader2 className={`w-16 h-16 animate-spin relative z-10 ${level === 'elementary' ? 'text-yellow-500' : 'text-green-600'}`} />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mt-8 mb-2">
              {level === 'elementary' ? '선생님이 꼼꼼히 읽어보고 있어요!' : 'AI 코치가 분석 중입니다'}
            </h3>
            <p className="text-gray-500 max-w-md">
              {level === 'elementary' ? '잠시만 기다려주세요. 멋진 성적표가 나올 거예요.' : '핵심 역량 기준에 맞춰 작성하신 계획을 검토하고 있습니다.'}
            </p>
          </div>
        )}

        {/* Step 3: Result */}
        {step === 'result' && evaluation && (
          <div className="animate-fade-in space-y-8 max-w-5xl mx-auto">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
              <div className={`p-6 md:p-8 flex items-center text-white bg-gradient-to-r ${
                level === 'elementary' ? 'from-yellow-400 to-orange-400' :
                level === 'middle' ? 'from-blue-600 to-cyan-500' :
                level === 'university' ? 'from-purple-700 to-indigo-600' :
                'from-green-700 to-teal-600'
              }`}>
                <Award className="w-10 h-10 mr-4 text-white opacity-90" />
                <div>
                    <h2 className="text-2xl md:text-3xl font-bold">
                      {level === 'elementary' ? '참 잘했어요!' : '평가 리포트'}
                    </h2>
                    <p className="text-white text-opacity-80 mt-1 text-sm md:text-base">
                      {LEVEL_DATA[level].label} 모드 진단 결과입니다.
                    </p>
                </div>
              </div>
              
              <div className="p-6 md:p-10">
                <MarkdownRenderer content={evaluation} level={level} />
              </div>
            </div>

            <div className="flex justify-center pb-12">
              <button 
                onClick={handleReset}
                className="bg-gray-800 hover:bg-gray-900 text-white font-bold py-4 px-10 rounded-full shadow-lg transition-all flex items-center transform hover:scale-105"
              >
                <RefreshCw className="w-5 h-5 mr-2" /> 다시 시도하기
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}