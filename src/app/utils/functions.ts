// reads an attribute of a model by its (dynamic) name, e.g. a table column
export const propertyOf = (model: object, attr: string): any => (model as Record<string, any>)[attr]

export const sum = <T>(xs: Readonly<T[]>, f: (t: T) => number): number => xs.reduce((total, x) => total + f(x), 0)

export const dateOrderingASC = (lhs: Date, rhs: Date): number => lhs.getTime() - rhs.getTime()

export const dateOrderingDESC = (lhs: Date, rhs: Date): number => rhs.getTime() - lhs.getTime()
