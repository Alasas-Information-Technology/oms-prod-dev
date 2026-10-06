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

import {
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

import {
  CategoryMasterWorkspace,
} from "@/components/oms/category-master/CategoryMasterWorkspace";

import {
  GradeMasterWorkspace,
} from "@/components/oms/grade-master/GradeMasterWorkspace";

import {
  AdditionalMasterWorkspace,
} from "./AdditionalMasterWorkspace";

import {
  SGMasterDataWorkspace,
} from "./SGMasterDataWorkspace";

import styles from "./SGMasters.module.css";

const MASTER_TABS = [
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

  {
    value:
      "tier",

    label:
      "Dependency Tier Master",
  },

  {
    value:
      "benefit",

    label:
      "Benefit Master",
  },
] as const;

export function SGMastersWorkspace() {
  const {
    setCustomCrumbs,
  } = usePageBarDispatch();

  const [
    activeTab,
    setActiveTab,
  ] =
    useState<string>(
      "deployment",
    );

  const activeLabel =
    MASTER_TABS.find(
      (tab) =>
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
  }, [
    activeLabel,
    setCustomCrumbs,
  ]);

  useEffect(() => {
    return () => {
      setCustomCrumbs(
        null,
      );
    };
  }, [setCustomCrumbs]);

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
        onValueChange={
          setActiveTab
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
              (tab) => (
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

        <TabsContent
          value="deployment"
          forceMount
          hidden={
            activeTab !==
            "deployment"
          }
          className={
            styles.tabContent
          }
        >
          <AdditionalMasterWorkspace kind="deployment" />
        </TabsContent>

        <TabsContent
          value="category"
          forceMount
          hidden={
            activeTab !==
            "category"
          }
          className={
            styles.tabContent
          }
        >
          <CategoryMasterWorkspace
            embedded
          />
        </TabsContent>

        <TabsContent
          value="designation"
          forceMount
          hidden={
            activeTab !==
            "designation"
          }
          className={
            styles.tabContent
          }
        >
          <AdditionalMasterWorkspace kind="designation" />
        </TabsContent>

        <TabsContent
          value="grade"
          forceMount
          hidden={
            activeTab !==
            "grade"
          }
          className={
            styles.tabContent
          }
        >
          <GradeMasterWorkspace
            embedded
          />
        </TabsContent>

        <TabsContent
          value="tier"
          forceMount
          hidden={
            activeTab !==
            "tier"
          }
          className={
            styles.tabContent
          }
        >
          <SGMasterDataWorkspace
            kind="tier"
            embedded
          />
        </TabsContent>

        <TabsContent
          value="benefit"
          forceMount
          hidden={
            activeTab !==
            "benefit"
          }
          className={
            styles.tabContent
          }
        >
          <SGMasterDataWorkspace
            kind="benefit"
            embedded
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}