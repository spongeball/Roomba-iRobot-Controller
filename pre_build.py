Import("env")
import subprocess

subprocess.run(
    ["bash", "compile_page_bytes.sh"],
    cwd=env["PROJECT_DIR"],
    check=True,
)
