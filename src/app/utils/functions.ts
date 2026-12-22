// reads an attribute of a model by its (dynamic) name, e.g. a table column
export const propertyOf = (model: object, attr: string): any => (model as Record<string, any>)[attr]

export const count = <T>(xs: Readonly<T[]>, p: (t: T) => boolean): number => {
    return xs.reduce((i, x) => (p(x) ? i + 1 : i), 0)
}

export const sum = <T>(xs: Readonly<T[]>, f: (t: T) => number): number => xs.reduce((total, x) => total + f(x), 0)

export const dateOrderingASC = (lhs: Date, rhs: Date): number => lhs.getTime() - rhs.getTime()

export const dateOrderingDESC = (lhs: Date, rhs: Date): number => rhs.getTime() - lhs.getTime()

export const partitionWith = <A, B>(xs: Readonly<Array<A>>, p: (t: A) => B | undefined): [B[], A[]] => {
    const match: B[] = []
    const noMatch: A[] = []

    xs.forEach(x => {
        const res = p(x)
        if (res) {
            match.push(res)
        } else {
            noMatch.push(x)
        }
    })

    return [match, noMatch]
}

export const partition = <A>(xs: Readonly<Array<A>>, p: (t: A) => boolean): [A[], A[]] => {
    const match: A[] = []
    const noMatch: A[] = []

    xs.forEach(x => {
        if (p(x)) {
            match.push(x)
        } else {
            noMatch.push(x)
        }
    })

    return [match, noMatch]
}
