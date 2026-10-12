"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import { usePageBarDispatch } from "@/components/ui/layouts/page-bar-context";

import {
  SGMasterDataWorkspace,
  type SGMasterKind,
} from "./SGMasterDataWorkspace";

import styles from "./SGMasters.module.css";

const MASTER_TABS:
  Array<{
    value:
      SGMasterKind;

    label:
      string;
  }> = [
    {
      value:
        "deployment",

      label:
        "Deployment Model",
    },

    {
      value:
        "category",

      label:
        "Category Master",
    },

    {
      value:
        "designation",

      label:
        "Designation Master",
    },

    {
      value:
        "grade",

      label:
        "Grade Master",
    },
  ];

export function SGMastersWorkspace() {
  const {
    setCustomCrumbs,
  } =
    usePageBarDispatch();

  const [
    activeTab,
    setActiveTab,
  ] =
    useState<SGMasterKind>(
      "deployment",
    );

  const activeLabel =
    MASTER_TABS.find(
      (
        tab,
      ) =>
        tab.value ===
        activeTab,
    )?.label ??
    "Deployment Model";

  useEffect(() => {
    setCustomCrumbs([
      {
        label:
          "Salary & Grade",
      },

      {
        label:
          "S&G Masters",
      },

      {
        label:
          activeLabel,

        isCurrent:
          true,
      },
    ]);

    return () =>
      setCustomCrumbs(
        null,
      );
  }, [
    activeLabel,
    setCustomCrumbs,
  ]);

  return (
    <div
      className={
        styles.page
      }
    >
      <Tabs
        value={
          activeTab
        }
        onValueChange={(
          value,
        ) =>
          setActiveTab(
            value as
              SGMasterKind,
          )
        }
        className={
          styles.tabs
        }
      >
        <div
          className={
            styles.topRow
          }
        >
          <h1
            className={
              styles.heading
            }
          >
            {
              activeLabel
            }
          </h1>

          <TabsList
            aria-label="Salary and Grade masters"
            className={
              styles.tabList
            }
          >
            {MASTER_TABS.map(
              (
                tab,
              ) => (
                <TabsTrigger
                  key={
                    tab.value
                  }
                  value={
                    tab.value
                  }
                  className={
                    styles.tabTrigger
                  }
                >
                  {
                    tab.label
                  }
                </TabsTrigger>
              ),
            )}
          </TabsList>
        </div>

        {MASTER_TABS.map(
          (
            tab,
          ) => (
            <TabsContent
              key={
                tab.value
              }
              value={
                tab.value
              }
              forceMount
              hidden={
                activeTab !==
                tab.value
              }
              className={
                styles.tabContent
              }
            >
              <SGMasterDataWorkspace
                kind={
                  tab.value
                }
                embedded
              />
            </TabsContent>
          ),
        )}
      </Tabs>
    </div>
  );
}