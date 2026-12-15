"""
Package the kit: one ZIP per skill (the format Claude, ChatGPT and Microsoft 365
Copilot accept for upload) and a copy of the skills in vscode/.github/skills,
where GitHub Copilot in VS Code looks for them.

The un-country-brief and un-hypothesis-report skills are written for the
Copilot agent made in Agent Builder, which reaches the server through the UN
Data Commons agent, so they are not copied for VS Code. Their zips are also
served by the field guide, so a copy goes to public/kit/.

    python3 kit/build.py
"""
import pathlib
import shutil
import zipfile

KIT = pathlib.Path(__file__).resolve().parent
SKILLS = KIT / "skills"
DIST = KIT / "dist"
VSCODE = KIT / "vscode" / ".github" / "skills"
PUBLIC = KIT.parent / "public" / "kit"
COPILOT_ONLY = {"un-country-brief", "un-hypothesis-report"}


def main():
    DIST.mkdir(exist_ok=True)
    shutil.rmtree(VSCODE, ignore_errors=True)
    for folder in sorted(p for p in SKILLS.iterdir() if (p / "SKILL.md").exists()):
        # the folder itself goes inside the zip, and its name must match the skill's name
        with zipfile.ZipFile(DIST / f"{folder.name}.zip", "w", zipfile.ZIP_DEFLATED) as z:
            for f in sorted(folder.rglob("*")):
                if f.is_file():
                    z.write(f, f.relative_to(SKILLS))
        if folder.name in COPILOT_ONLY:
            PUBLIC.mkdir(parents=True, exist_ok=True)
            shutil.copy2(DIST / f"{folder.name}.zip", PUBLIC / f"{folder.name}.zip")
            print(f"{folder.name}: dist/{folder.name}.zip, public/kit/{folder.name}.zip")
            continue
        shutil.copytree(folder, VSCODE / folder.name)
        print(f"{folder.name}: dist/{folder.name}.zip, vscode/.github/skills/{folder.name}/")


if __name__ == "__main__":
    main()
