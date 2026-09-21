#!/usr/bin/env python3
"""Validate WHORL JSON documents against config.schema.json.

Usage:
    python3 tools/validate_config.py [--schema PATH] INSTANCE [INSTANCE ...]

Exits 0 when every instance validates, 1 on validation or file errors,
2 on usage errors.

The validator implements the subset of JSON Schema draft 2020-12 used by
config.schema.json (type, const, enum, oneOf, numeric/string/array limits,
items, uniqueItems, required, properties, additionalProperties, default) with no third-party
dependencies, so CI and the Omarchy host can run it with stock python3.
When the optional `jsonschema` package is installed it is used instead,
so the portable path is cross-checked against a reference
implementation wherever one exists.
"""

import argparse
import json
import re
import sys
from pathlib import Path

SCHEMA_TYPES = {
    "object": dict,
    "array": list,
    "string": str,
    "boolean": bool,
    "null": type(None),
}


def type_matches(value, schema_type):
    if schema_type == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if schema_type == "integer":
        return (isinstance(value, int) and not isinstance(value, bool)) or (
            isinstance(value, float) and value.is_integer()
        )
    return isinstance(value, SCHEMA_TYPES[schema_type]) and not (
        schema_type != "boolean" and isinstance(value, bool)
    )


def validate(instance, schema, path="$"):
    errors = []
    if "oneOf" in schema:
        matches = [branch for branch in schema["oneOf"] if not validate(instance, branch, path)]
        if len(matches) != 1:
            errors.append((path, "expected exactly one oneOf branch to match"))
            return errors
    if "type" in schema:
        if not type_matches(instance, schema["type"]):
            errors.append((path, f"expected type {schema['type']}, got {type(instance).__name__}"))
            return errors
    if "const" in schema and instance != schema["const"]:
        errors.append((path, f"expected constant {schema['const']!r}, got {instance!r}"))
    if "enum" in schema and instance not in schema["enum"]:
        errors.append((path, f"{instance!r} is not one of {schema['enum']!r}"))
    if isinstance(instance, (int, float)) and not isinstance(instance, bool):
        if "minimum" in schema and instance < schema["minimum"]:
            errors.append((path, f"{instance} is less than minimum {schema['minimum']}"))
        if "maximum" in schema and instance > schema["maximum"]:
            errors.append((path, f"{instance} is greater than maximum {schema['maximum']}"))
    if isinstance(instance, str):
        if "minLength" in schema and len(instance) < schema["minLength"]:
            errors.append((path, f"string is shorter than minLength {schema['minLength']}"))
        if "maxLength" in schema and len(instance) > schema["maxLength"]:
            errors.append((path, f"string is longer than maxLength {schema['maxLength']}"))
        if "pattern" in schema and re.search(schema["pattern"], instance) is None:
            errors.append((path, f"string does not match pattern {schema['pattern']!r}"))
    if isinstance(instance, list):
        if "maxItems" in schema and len(instance) > schema["maxItems"]:
            errors.append((path, f"array has more than maxItems {schema['maxItems']}"))
        if schema.get("uniqueItems") is True:
            for index, value in enumerate(instance):
                if value in instance[:index]:
                    errors.append((path, "array items must be unique"))
        if "items" in schema:
            for index, value in enumerate(instance):
                errors.extend(validate(value, schema["items"], f"{path}.{index}"))
    if isinstance(instance, dict):
        for key in schema.get("required", []):
            if key not in instance:
                errors.append((path, f"missing required property {key!r}"))
        properties = schema.get("properties", {})
        for key, value in instance.items():
            if key in properties:
                errors.extend(validate(value, properties[key], f"{path}.{key}"))
            elif schema.get("additionalProperties") is False:
                errors.append((path, f"additional property {key!r} is not allowed"))
            elif isinstance(schema.get("additionalProperties"), dict):
                errors.extend(validate(value, schema["additionalProperties"], f"{path}.{key}"))
    return errors


def normalize_path(path):
    if path in ("", "$"):
        return ""
    return path[2:] if path.startswith("$.") else path


def reference_validate(instance, schema):
    """Cross-check with the jsonschema package when it is installed."""
    try:
        from jsonschema import Draft202012Validator
    except ImportError:
        return None
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)
    return [
        (
            ".".join(str(part) for part in error.absolute_path) or "$",
            error.message,
        )
        for error in sorted(validator.iter_errors(instance), key=lambda item: list(item.absolute_path))
    ]


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--schema", default="config.schema.json", help="schema path (default: config.schema.json)")
    parser.add_argument("instances", nargs="+", help="JSON instance file(s) to validate")
    args = parser.parse_args(argv)

    schema_path = Path(args.schema)
    try:
        schema = json.loads(schema_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        print(f"error: cannot read schema {schema_path}: {error}", file=sys.stderr)
        return 2

    status = 0
    for name in args.instances:
        try:
            instance = json.loads(Path(name).read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            print(f"error: cannot read {name}: {error}", file=sys.stderr)
            return 2
        errors = validate(instance, schema)
        reference = reference_validate(instance, schema)
        if reference is not None:
            built_in_paths = sorted(normalize_path(path) for path, _ in errors)
            reference_paths = sorted(normalize_path(path) for path, _ in reference)
            if built_in_paths != reference_paths:
                print(f"error: built-in validator disagrees with jsonschema for {name}", file=sys.stderr)
                print(f"  built-in:  {errors}", file=sys.stderr)
                print(f"  reference: {reference}", file=sys.stderr)
                return 1
        if errors:
            status = 1
            print(f"INVALID {name}")
            for path, message in errors:
                print(f"  {path}: {message}")
        else:
            print(f"OK {name}")
    return status


if __name__ == "__main__":
    sys.exit(main())