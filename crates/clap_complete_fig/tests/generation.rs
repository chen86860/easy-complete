use clap::{Arg, ArgAction, Command, ValueHint};
use clap_complete::generate;
use clap_complete_fig::Fig;

fn render(mut cmd: Command) -> String {
    let mut buf = Vec::new();
    let name = cmd.get_name().to_owned();
    generate(Fig, &mut cmd, name, &mut buf);
    String::from_utf8(buf).expect("generated spec must be valid UTF-8")
}

#[test]
fn generates_subcommands_options_aliases_and_possible_values() {
    let cmd = Command::new("demo")
        .about("Demo CLI with \"quotes\" and\nnewlines")
        .arg(
            Arg::new("verbose")
                .short('v')
                .long("verbose")
                .action(ArgAction::Count)
                .help("Increase verbosity"),
        )
        .arg(
            Arg::new("format")
                .long("format")
                .value_parser(["json", "text"])
                .help("Output format"),
        )
        .arg(
            Arg::new("secret-flag")
                .long("secret-flag")
                .hide(true)
                .action(ArgAction::SetTrue),
        )
        .subcommand(
            Command::new("deploy")
                .visible_alias("dep")
                .about("Deploy a release")
                .arg(
                    Arg::new("config")
                        .long("config")
                        .value_hint(ValueHint::FilePath)
                        .required(true),
                ),
        )
        .subcommand(Command::new("internal-hidden").hide(true));

    let spec = render(cmd);

    assert!(spec.contains("const completion: Fig.Spec = {"));
    assert!(spec.contains("name: \"demo\""));
    assert!(spec.contains("export default completion;"));
    // Subcommand + visible alias emitted as array
    assert!(spec.contains(r#"name: ["deploy", "dep"]"#));
    // Options & repeatable flag (-v Count)
    assert!(spec.contains("\"-v\""));
    assert!(spec.contains("\"--verbose\""));
    assert!(spec.contains("isRepeatable: true"));
    // Possible values & filepaths template
    assert!(spec.contains("\"json\""));
    assert!(spec.contains("\"text\""));
    assert!(spec.contains("template: \"filepaths\""));
    // Hidden subcommands and options are marked hidden: true
    assert!(spec.contains("hidden: true"));
    // Quotes in descriptions must be escaped and newlines collapsed
    assert!(spec.contains(r#"\"quotes\""#));
    assert!(!spec.contains("and\nnewlines"));
}

#[test]
fn handles_positional_variadic_and_dir_value_hints() {
    let cmd = Command::new("copy").arg(
        Arg::new("dest")
            .value_hint(ValueHint::DirPath)
            .num_args(1..)
            .required(true),
    );

    let spec = render(cmd);
    assert!(spec.contains("name: \"dest\""));
    assert!(spec.contains("isVariadic: true"));
    assert!(spec.contains("template: \"folders\""));
}
