import pathlib, sys
p = pathlib.Path("node_modules/@react-native/gradle-plugin/settings.gradle.kts")
t = p.read_text()
old = 'version("1.0.0")'
assert old in t, "foojay 1.0.0 pattern not found"
p.write_text(t.replace(old, 'version("0.8.0")'))
print("foojay pinned to 0.8.0")
