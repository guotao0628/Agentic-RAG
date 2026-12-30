"""Agentic RAG companion: five small deterministic checks. Python 3.10+."""
import argparse


def evidence():
    catalog = {"A": ("Wed", "closed"), "B": ("Sat", "09:00")}

    def answer(day):
        for key, (weekday, hours) in catalog.items():
            if weekday == day:
                return f"{hours} [{key}]"
        return "unknown"

    before = answer("Sat")
    del catalog["B"]
    return before + " -> " + answer("Sat")


def retrieval():
    # Reciprocal rank fusion over two fixed candidate lists.
    rankings = ("ACB", "BCA")
    score = {k: sum(1 / (61 + order.index(k)) for order in rankings)
             for k in "ABC"}
    # C has two second places. A and B each have a first and a third.
    ordered = sorted(score, key=lambda k: (-score[k], k))
    groups = []
    for value in sorted(set(score.values()), reverse=True):
        groups.append(" = ".join(key for key in ordered if score[key] == value))
    ranking = " > ".join(groups)
    return f"RRF {ranking} | target C rank {ordered.index('C') + 1}"


def planning():
    def run(source):
        facts = {}
        calls = 0
        for park in ("A", "B"):
            if calls == 2:
                break
            calls += 1
            if park in source:
                facts[park] = source[park]
        verdict = "open" if len(facts) == 2 and all(facts.values()) else "unknown"
        return f"{calls} calls, {verdict}"

    return run({"A": True, "B": True}) + " | " + run({"A": True})


def cache():
    # All three examples have the same access scope and a similar intent.
    def check(day, age):
        if age >= 60:
            return "expired"
        return "reuse" if day == "Mon" else "refetch"

    return " / ".join([check("Mon", 10), check("Tue", 10), check("Mon", 60)])


def memory():
    events = [(1, "kg"), (2, "g")]
    results = list(reversed(events))
    # Retrieval order is independent of the effective revision.
    naive = results[-1][1]
    current = max(results, key=lambda e: e[0])[1]
    return f"last hit {naive} | latest revision {current}"


CASES = {
    2: (evidence, "09:00 [B] -> unknown"),
    8: (retrieval, "RRF A = B > C | target C rank 3"),
    12: (planning, "2 calls, open | 2 calls, unknown"),
    15: (cache, "reuse / refetch / expired"),
    19: (memory, "last hit kg | latest revision g"),
}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("chapter", type=int, choices=CASES, nargs="?")
    chapter = parser.parse_args().chapter
    for number in ([chapter] if chapter else CASES):
        example, expected = CASES[number]
        result = example()
        if result != expected:
            raise AssertionError((number, result, expected))
        print(result)
