// Stands in for the test runner, so the page can use the fixtures of the tests
export const vi = {
  stubGlobal: (name: string, value: unknown) => { Object.assign(window, { [name]: value }) },
  fn: (work?: (...all: unknown[]) => unknown) => work ?? (() => undefined),
}
