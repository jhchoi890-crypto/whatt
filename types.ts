import { ReactNode } from 'react';

export type LevelKey = 'elementary' | 'middle' | 'high' | 'university' | 'adult';

export interface ScenarioData {
  background: string;
  problem: string[];
  requirements: string[];
}

export interface LevelConfig {
  label: string;
  icon: ReactNode;
  color: string;
  scenario: ScenarioData;
  systemPrompt: string;
}

export type LevelDataMap = Record<LevelKey, LevelConfig>;

export type Step = 'input' | 'loading' | 'result';