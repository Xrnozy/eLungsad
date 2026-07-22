type Step = { id: string; label: string };

type FlowStepperProps = {
  steps: Step[];
  currentId: string;
  completedThrough?: number;
  onStepClick?: (id: string) => void;
};

export default function FlowStepper({
  steps,
  currentId,
  completedThrough = -1,
  onStepClick,
}: FlowStepperProps) {
  const currentIndex = steps.findIndex((s) => s.id === currentId);

  return (
    <nav className="flow-stepper" aria-label="Progress">
      {steps.map((step, index) => {
        const active = step.id === currentId;
        const complete = index < currentIndex || index <= completedThrough;
        const clickable = onStepClick && (complete || active);

        const className = [
          "flow-stepper__step",
          active ? "active" : "",
          complete ? "complete" : "",
        ]
          .filter(Boolean)
          .join(" ");

        const content = (
          <>
            <span className="flow-stepper__num">{index + 1}</span>
            <span className="flow-stepper__label">{step.label}</span>
          </>
        );

        if (clickable) {
          return (
            <button
              key={step.id}
              type="button"
              className={className}
              onClick={() => onStepClick(step.id)}
            >
              {content}
            </button>
          );
        }

        return (
          <div key={step.id} className={className} aria-current={active ? "step" : undefined}>
            {content}
          </div>
        );
      })}
    </nav>
  );
}
