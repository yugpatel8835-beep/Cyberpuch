export interface PlanStep {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  phase: string;
  completed: boolean;
}

export interface FirstStep {
  action: string;
  minutes: number;
  whyEasy: string;
  completed: boolean;
}

export interface SmartTip {
  headline: string;
  detail: string;
}

export interface TaskPlan {
  id: string;
  goal: string;
  title: string;
  createdAt: string;
  firstStep: FirstStep;
  smartTip: SmartTip;
  steps: PlanStep[];
}

export interface PlanResponsePayload {
  title: string;
  firstStep: {
    action: string;
    minutes: number;
    whyEasy: string;
  };
  smartTip: {
    headline: string;
    detail: string;
  };
  steps: Array<{
    title: string;
    detail: string;
    minutes: number;
    phase: string;
  }>;
}

export interface SplitStepResponsePayload {
  steps: Array<{
    title: string;
    detail: string;
    minutes: number;
  }>;
}
