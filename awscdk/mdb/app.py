#!/usr/bin/env python3
import logging

import aws_cdk as cdk
from configparser import ConfigParser

from app import build_stack


if __name__ == "__main__":
    config = ConfigParser()
    config.read("config.ini")

    logging.basicConfig(
        format="%(asctime)s [%(levelname)5s] %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
        level=logging.NOTSET,
    )

    if config.has_option("iam", "role_prefix"):
        synthesizer = cdk.DefaultStackSynthesizer(
            deploy_role_arn="arn:${AWS::Partition}:iam::${AWS::AccountId}:role/"
            + config["iam"]["role_prefix"]
            + "-cdk-${Qualifier}-deploy-role-${AWS::Region}",
            file_asset_publishing_role_arn="arn:${AWS::Partition}:iam::${AWS::AccountId}:role/"
            + config["iam"]["role_prefix"]
            + "-cdk-${Qualifier}-file-publishing-role-${AWS::Region}",
            image_asset_publishing_role_arn="arn:${AWS::Partition}:iam::${AWS::AccountId}:role/"
            + config["iam"]["role_prefix"]
            + "-cdk-${Qualifier}-image-publishing-role-${AWS::Region}",
            cloud_formation_execution_role="arn:${AWS::Partition}:iam::${AWS::AccountId}:role/"
            + config["iam"]["role_prefix"]
            + "-cdk-${Qualifier}-cfn-exec-role-${AWS::Region}",
            lookup_role_arn="arn:${AWS::Partition}:iam::${AWS::AccountId}:role/"
            + config["iam"]["role_prefix"]
            + "-cdk-${Qualifier}-lookup-role-${AWS::Region}",
        )
    else:
        synthesizer = cdk.DefaultStackSynthesizer()

    app = cdk.App()
    build_stack(app, config, synthesizer=synthesizer)
    app.synth()
