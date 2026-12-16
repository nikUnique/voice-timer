# React Rules

## Do not lie about hook dependencies

Never suppress `react-hooks/exhaustive-deps` or omit a value from a dependency
array just to silence the linter or avoid a re-run. List every value the hook
reads. If an effect must run only once, guard it with a ref or condition
instead of hiding the dependency.
