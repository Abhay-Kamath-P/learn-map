"""Load the expanded curriculum and assemble assessment banks from authored cases."""
from pathlib import Path
import random


def load_curriculum(root: Path):
    groups = {}
    for line in (root / "curriculum.txt").read_text(encoding="utf-8-sig").splitlines():
        if line.startswith("["):
            code = line[1:-1]
            groups[code] = []
        elif line.strip():
            groups[code].append(line.split("|"))

    for code, cases in groups.items():
        for index, (title, rule, scenario, outcome, wrong_a, wrong_b) in enumerate(cases):
            key = f"{code}{index+1}"
            nearby = [cases[(index + n) % len(cases)] for n in (1, 2, 3)]
            other_titles = [case[0] for case in nearby]
            other_rules = [case[1] for case in nearby]
            explanation = f"{scenario}. The result is: {outcome}. This follows because {rule}."
            misses = [
                (wrong_a, f"{wrong_a} conflicts with the governing rule: {rule}."),
                (wrong_b, f"{wrong_b} is inconsistent with the expected result: {outcome}."),
            ]
            questions = []

            def question(text, correct, alternatives, reasoning):
                options = [(correct, reasoning), *alternatives]
                random.Random(f"{key}-{len(questions)}").shuffle(options)
                questions.append({
                    "text": text,
                    "options": [option for option, _ in options],
                    "answer": next(i for i, (option, _) in enumerate(options) if option == correct),
                    "explanation": reasoning,
                    "feedback": [feedback for _, feedback in options],
                })

            def choices(values):
                return [(value, f"This describes {case[0]}. Here the applicable concept is {title}.")
                        for value, case in zip(values, nearby)]

            question(f"{scenario}. What is the result?", outcome, misses, explanation)
            question(f"Which rule defines {title}?", rule, choices(other_rules), explanation)
            question(f"Which concept best explains this example? {scenario}. Result: {outcome}.",
                     title, choices(other_titles), explanation)
            question(f"A student proposes: {wrong_a}. Which rule identifies the mistake in this case? {scenario}.",
                     rule, choices(other_rules), explanation)
            question(f"Consider {title}. Which case illustrates its rule?",
                     scenario, choices([case[2] for case in nearby]), explanation)
            question(f"{scenario}. Which conclusion and reasoning belong together?",
                     f"{outcome} because {rule}",
                     [(f"{wrong_a} because {other_rules[0]}", misses[0][1]),
                      (f"{wrong_b} because {other_rules[1]}", misses[1][1])], explanation)
            question(f"For {title}, which statement about this case needs correction? {scenario}.",
                     wrong_a, [(outcome, "This is the expected result."), (rule, "This is the applicable rule.")],
                     f"The statement to correct is: {wrong_a}. {explanation}")
            question(f"{scenario}. A peer claims: {wrong_b}. What should replace that conclusion?",
                     outcome, [(wrong_a, misses[0][1]), (wrong_b, misses[1][1])], explanation)

            yield {
                "id": key,
                "title": title,
                "lesson": f"In {title.lower()}, the guiding rule is that {rule}. Apply it to the current state and use the conditions stated in the problem.",
                "example": explanation,
                "prompt": f"{scenario}. Explain the result in your own words and why {wrong_a.lower()} would be incorrect.",
                "rubric": [f"State the rule: {rule}.", f"Derive the result: {outcome}.",
                           f"Explain the error in the alternative: {wrong_a}."],
                "questions": questions,
            }
