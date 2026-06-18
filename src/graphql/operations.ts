import { graphql } from "@/generated/graphql";

export const BOOTSTRAP_QUERY = graphql(`
  query Bootstrap {
    me {
      id
      name
      email
      image
      memberships {
        id
        role
        team {
          id
          name
          slug
        }
      }
    }
    teams {
      id
      name
      slug
      description
      memberships {
        id
        role
        user {
          id
          name
          email
          image
        }
      }
      projects {
        id
        teamId
        name
        key
        description
        color
        archivedAt
        createdAt
        updatedAt
        labels {
          id
          name
          color
        }
      }
    }
  }
`);

export const DASHBOARD_QUERY = graphql(`
  query Dashboard($teamId: ID!, $projectId: ID!, $taskTake: Int = 12) {
    projects(teamId: $teamId) {
      id
      teamId
      name
      key
      description
      color
      archivedAt
      labels {
        id
        name
        color
      }
    }
    tasks(projectId: $projectId, pagination: { take: $taskTake }) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      items {
        id
        title
        description
        status
        priority
        dueDate
        createdAt
        updatedAt
        assignee {
          id
          name
          email
          image
        }
        reporter {
          id
          name
          email
          image
        }
        labels {
          id
          name
          color
        }
        comments {
          id
          body
          createdAt
          author {
            id
            name
            email
            image
          }
        }
      }
    }
    activityFeed(teamId: $teamId, pagination: { take: 8 }) {
      totalCount
      items {
        id
        type
        message
        createdAt
        user {
          id
          name
          email
          image
        }
        project {
          id
          name
          key
        }
        task {
          id
          title
        }
      }
    }
    taskAnalytics(projectId: $projectId, range: 14) {
      completionRate
      overdueCount
      openTaskCount
      cycleTimeDays
      workloadByAssignee {
        assigneeId
        assigneeName
        openTaskCount
      }
      statusTrend {
        date
        backlog
        todo
        inProgress
        review
        done
        canceled
      }
      priorityDistribution {
        priority
        count
      }
    }
  }
`);

export const CREATE_TASK_MUTATION = graphql(`
  mutation CreateTask($input: CreateTaskInput!) {
    createTask(input: $input) {
      id
      title
      status
      priority
    }
  }
`);

export const UPDATE_TASK_STATUS_MUTATION = graphql(`
  mutation UpdateTaskStatus($id: ID!, $status: TaskStatus!) {
    updateTaskStatus(id: $id, status: $status) {
      id
      status
      updatedAt
    }
  }
`);

export const ADD_COMMENT_MUTATION = graphql(`
  mutation AddComment($taskId: ID!, $body: String!) {
    addComment(taskId: $taskId, body: $body) {
      id
      body
      createdAt
      author {
        id
        name
        email
      }
    }
  }
`);
